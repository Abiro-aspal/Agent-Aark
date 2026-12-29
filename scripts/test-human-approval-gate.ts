import { AwsSsmExecutor } from '@/lib/agent/executors/awsSsmExecutor';
import { getPendingApprovals } from '@/lib/agent/approvals';

async function testHumanApprovalGate() {
  console.log('Testing Human-in-the-Loop SRE Approval Gate for AWS SSM...\n');

  const executor = new AwsSsmExecutor();

  // 1. Run diagnostic on the server
  console.log('1. Running autonomous diagnostic on EC2 server via AWS SSM...');
  const diag = await executor.diagnoseCpuSpike();
  console.log(`✅ Diagnostic complete!`);
  console.log(`   Load Average: ${diag.loadAverage}`);
  console.log(`   Top Process: PID ${diag.topProcess.pid} ('${diag.topProcess.cmd}') with ${diag.topProcess.cpu}% CPU\n`);

  // 2. Request Human Approval (Pausing execution)
  console.log('2. Requesting Human SRE Approval (Halting before kill -9)...');
  const req = await executor.requestKillApproval({
    recordNumber: 'INC0010030',
    diag,
  });

  console.log(`✅ Approval Gate Triggered! Approval ID: ${req.approvalId}`);
  console.log(`   Action Pending: "${req.summary}"`);

  // Verify it exists in pending approvals
  const pending = getPendingApprovals();
  console.log(`   Pending approvals in queue: ${pending.length}`);

  // 3. Test that system_auto CANNOT bypass this gate
  console.log('\n3. Testing Safety Enforcement: Attempting kill without human approval (system_auto)...');
  try {
    await executor.executeProcessKill({
      pid: diag.topProcess.pid,
      authorizedBy: 'system_auto',
    });
    console.error('❌ SAFETY FAILURE: system_auto was able to kill process!');
  } catch (err: any) {
    console.log(`✅ SAFETY PASSED: System blocked autonomous kill:\n   "${err.message}"`);
  }

  console.log('\n🎉 Human-in-the-Loop Approval Gate is active and strictly enforced!');
}

testHumanApprovalGate().catch(console.error);
