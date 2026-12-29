import {
  SSMClient,
  SendCommandCommand,
  GetCommandInvocationCommand,
} from '@aws-sdk/client-ssm';
import { recordPendingApproval } from '@/lib/agent/approvals';
import { addWorkNote } from '@/lib/tools/addWorkNote';
import { writeAuditEvent } from '@/lib/agent/audit';

export interface CpuProcessInfo {
  pid: string;
  ppid: string;
  cmd: string;
  cpu: number;
}

export const SYSTEM_PROTECTED_PIDS = new Set(['1', '2']);
export const SYSTEM_PROTECTED_COMMANDS = [
  'systemd',
  'init',
  'kthreadd',
  'amazon-ssm-agent',
  'sshd',
  'journald',
  'dbus-daemon',
  'rsyslog',
  'udevd',
  'agetty',
  'auditd',
  'polkitd',
];

export function isSystemProtectedProcess(pid: string, cmd: string): boolean {
  if (SYSTEM_PROTECTED_PIDS.has(pid)) return true;
  const cmdLower = (cmd || '').toLowerCase();
  return SYSTEM_PROTECTED_COMMANDS.some((p) => cmdLower.includes(p));
}

export interface DiagnosticResult {
  instanceId: string;
  topProcess: CpuProcessInfo;
  allProcesses: CpuProcessInfo[];
  loadAverage: string;
  rawOutput: string;
  isElevated: boolean;
  runawayProcess: CpuProcessInfo | null;
}

export class AwsSsmExecutor {
  private ssm: SSMClient;
  private region: string;
  private instanceId: string;

  constructor(region?: string, instanceId?: string) {
    this.region = region || process.env.AWS_REGION || 'eu-north-1';
    const resolvedInstanceId = instanceId || process.env.TARGET_SERVER_INSTANCE_ID;
    if (!resolvedInstanceId) {
      throw new Error('TARGET_SERVER_INSTANCE_ID environment variable is missing.');
    }
    this.instanceId = resolvedInstanceId;
    this.ssm = new SSMClient({ region: this.region });
  }

  /**
   * Run raw shell commands via AWS SSM and wait for output
   */
  async runCommand(commands: string[]): Promise<{ success: boolean; output: string; exitCode: number }> {
    const sendCmd = new SendCommandCommand({
      InstanceIds: [this.instanceId],
      DocumentName: 'AWS-RunShellScript',
      Parameters: { commands },
    });

    const sendRes = await this.ssm.send(sendCmd);
    const commandId = sendRes.Command?.CommandId;

    if (!commandId) {
      throw new Error(`Failed to send SSM command to instance ${this.instanceId}`);
    }

    // Poll for completion (up to 30 seconds)
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const getCmd = new GetCommandInvocationCommand({
          CommandId: commandId,
          InstanceId: this.instanceId,
        });
        const getRes = await this.ssm.send(getCmd);
        const status = getRes.Status;

        if (status === 'Success') {
          return {
            success: true,
            output: getRes.StandardOutputContent || '',
            exitCode: getRes.ResponseCode || 0,
          };
        }

        if (status === 'Failed' || status === 'Cancelled' || status === 'TimedOut') {
          return {
            success: false,
            output: getRes.StandardErrorContent || getRes.StandardOutputContent || `Command status: ${status}`,
            exitCode: getRes.ResponseCode || 1,
          };
        }
      } catch (err: any) {
        // Invocation may still be in transit
      }
    }

    throw new Error(`SSM Command ${commandId} timed out on instance ${this.instanceId}`);
  }

  /**
   * Step 1: Safe Diagnostic — Inspects CPU load and identifies rogue process
   */
  async diagnoseCpuSpike(): Promise<DiagnosticResult> {
    const script = [
      'echo "=== UPTIME ==="',
      'uptime',
      'echo "=== TOP PROCESSES ==="',
      'ps -eo pid,ppid,%cpu,cmd --sort=-%cpu | head -n 6',
    ];

    const result = await this.runCommand(script);
    const output = result.output;

    // Parse uptime
    const uptimeMatch = output.match(/load average:\s*([0-9.,\s]+)/i);
    const loadAverage = uptimeMatch ? uptimeMatch[1].trim() : 'Unknown';

    // Parse top processes
    const lines = output.split('\n');
    const processes: CpuProcessInfo[] = [];

    let inProcessBlock = false;
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.includes('=== TOP PROCESSES ===')) {
        inProcessBlock = true;
        continue;
      }
      if (!inProcessBlock || trimmed.startsWith('PID') || !trimmed) continue;

      const parts = trimmed.split(/\s+/);
      if (parts.length >= 4) {
        const pid = parts[0];
        const ppid = parts[1];
        const cpu = parseFloat(parts[2]) || 0;
        const cmd = parts.slice(3).join(' ');
        processes.push({ pid, ppid, cmd, cpu });
      }
    }

    // Separate non-system user workloads from protected system daemons
    const userWorkloadProcesses = processes.filter(
      (p) => !isSystemProtectedProcess(p.pid, p.cmd)
    );

    const topProcess = processes[0] || {
      pid: 'unknown',
      ppid: '0',
      cmd: 'idle / kernel',
      cpu: 0,
    };

    // Parse load average
    const oneMinLoad = parseFloat(loadAverage.split(',')[0]?.trim() || '0') || 0;

    // Runaway process must be a non-system workload with elevated CPU (>= 15%), or significant load with top user process
    const runawayProcess =
      userWorkloadProcesses.find((p) => p.cpu >= 15) ||
      (oneMinLoad > 0.8 && userWorkloadProcesses.length > 0 && userWorkloadProcesses[0].cpu > 5
        ? userWorkloadProcesses[0]
        : null);

    const isElevated = Boolean(runawayProcess) || oneMinLoad > 1.2;

    return {
      instanceId: this.instanceId,
      topProcess: runawayProcess || topProcess,
      allProcesses: processes,
      loadAverage,
      rawOutput: output,
      isElevated,
      runawayProcess,
    };
  }

  /**
   * Step 2: Human Approval Gate & Safe Check
   * Halts autonomous execution, logs work note to ServiceNow, and requests SRE approval.
   */
  async requestKillApproval(params: {
    recordNumber: string;
    diag: DiagnosticResult;
  }): Promise<{ approvalId: string; summary: string }> {
    const { topProcess, instanceId, loadAverage } = params.diag;
    const actionDescription = `Terminate rogue process PID ${topProcess.pid} ('${topProcess.cmd}') consuming ${topProcess.cpu}% CPU on EC2 instance ${instanceId}.`;

    const approval = recordPendingApproval({
      tool: 'killProcess',
      args: {
        instanceId,
        pid: topProcess.pid,
        cmd: topProcess.cmd,
        cpu: topProcess.cpu,
        command: `kill -9 ${topProcess.pid}`,
      },
      recordNumber: params.recordNumber,
    });

    // Write audit event
    writeAuditEvent({
      ts: new Date().toISOString(),
      runId: `run_${Date.now()}`,
      recordNumber: params.recordNumber,
      type: 'pending_approval',
      outcome: 'pending_approval',
      tool: 'killProcess',
      resultSummary: `High-Risk Action Paused: SRE Approval required before executing 'kill -9 ${topProcess.pid}' on ${instanceId}.`,
      args: {
        instanceId,
        pid: topProcess.pid,
        cmd: topProcess.cmd,
        cpu: topProcess.cpu,
        approvalId: approval.approvalId,
      },
    });

    // Add informative work note to ServiceNow
    await addWorkNote({
      number: params.recordNumber,
      note: [
        `[Agent AARK SRE Diagnostic - AWS Systems Manager]`,
        `• Target Instance: ${instanceId} (Region: ${this.region})`,
        `• System Load Average: ${loadAverage}`,
        `• Identified Rogue Process: PID ${topProcess.pid} ('${topProcess.cmd}') consuming ${topProcess.cpu}% CPU`,
        `• Proposed Remediation: Execute 'kill -9 ${topProcess.pid}'`,
        `⚠️ GATE ENFORCEMENT: Process termination is a high-risk destructive action. Execution is PAUSED awaiting human SRE approval.`,
      ].join('\n'),
    }).catch(() => {});

    return {
      approvalId: approval.approvalId,
      summary: actionDescription,
    };
  }

  /**
   * Step 3: Destructive Execution (Executed ONLY after Human Approval)
   */
  async executeProcessKill(params: {
    pid: string;
    authorizedBy: string;
    recordNumber?: string;
  }): Promise<{ success: boolean; output: string }> {
    if (!/^admin:[^@\s]+@[^@\s]+$/.test(params.authorizedBy)) {
      throw new Error(
        "Safety Violation: 'kill -9' requires an authenticated administrator approval."
      );
    }
    if (!/^[1-9]\d{0,6}$/.test(params.pid) || Number(params.pid) > 4_194_304) {
      throw new Error('Safety Violation: process ID must be a valid Linux PID.');
    }

    const commands = [
      `echo "Executing authorized process kill for PID ${params.pid}..."`,
      `kill -9 ${params.pid}`,
      'sleep 1',
      'echo "=== POST-KILL PROCESS CHECK ==="',
      `ps -p ${params.pid} || echo "Process ${params.pid} successfully terminated."`,
      'echo "=== UPDATED CPU LOAD ==="',
      'uptime',
    ];

    const result = await this.runCommand(commands);

    if (params.recordNumber) {
      writeAuditEvent({
        ts: new Date().toISOString(),
        runId: `run_${Date.now()}`,
        recordNumber: params.recordNumber,
        type: 'tool_result',
        outcome: result.success ? 'success' : 'failure',
        tool: 'killProcess',
        resultSummary: `Executed 'kill -9 ${params.pid}' authorized by ${params.authorizedBy}.`,
        args: {
          instanceId: this.instanceId,
          pid: params.pid,
          authorizedBy: params.authorizedBy,
          output: result.output,
        },
      });

      await addWorkNote({
        number: params.recordNumber,
        note: [
          `[Agent AARK SRE Remediation - Human Authorized]`,
          `• Action: Terminated rogue process PID ${params.pid} via AWS SSM.`,
          `• Authorized By: Human SRE (${params.authorizedBy})`,
          `• Verification Output:`,
          result.output.trim(),
        ].join('\n'),
      }).catch(() => {});
    }

    return result;
  }

  /**
   * Step 4: Verification — Confirms CPU returned to healthy state (< 10%)
   */
  async verifyCpuRecovery(): Promise<{ healthy: boolean; currentLoad: string; output: string }> {
    const commands = [
      'uptime',
      'ps -eo pid,%cpu,cmd --sort=-%cpu | head -n 5',
    ];

    const result = await this.runCommand(commands);
    const output = result.output;

    const uptimeMatch = output.match(/load average:\s*([0-9.,\s]+)/i);
    const currentLoad = uptimeMatch ? uptimeMatch[1].trim() : 'Unknown';

    // Parse top CPU percentage
    const lines = output.split('\n');
    let maxCpu = 0;
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 3 && !line.includes('PID') && !line.includes('uptime')) {
        const cpuVal = parseFloat(parts[1]) || 0;
        if (cpuVal > maxCpu) maxCpu = cpuVal;
      }
    }

    return {
      healthy: maxCpu < 15,
      currentLoad,
      output,
    };
  }
}
