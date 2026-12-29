/**
 * Shared CloudWatch Alert & Approval Constants and Helpers
 * Defines popup priority filtering and CloudWatch alert structure.
 */

export const POPUP_PRIORITIES = ['P1', 'P2'] as const;

export type PopupPriority = typeof POPUP_PRIORITIES[number];

/**
 * Returns true if the incident priority qualifies for a real-time UI pop-up alert (P1 or P2 only).
 * P3 and P4 must never trigger a pop-up.
 */
export function shouldShowAlertPopup(priority?: string | number | null): boolean {
  if (!priority) return false;
  const p = priority.toString().trim().toUpperCase();

  // Match 1, 2, P1, P2, Critical, High
  if (p === '1' || p === '2' || p === 'P1' || p === 'P2') {
    return true;
  }
  if (p.startsWith('P1') || p.startsWith('P2')) {
    return true;
  }
  if (p.includes('1 - CRITICAL') || p.includes('2 - HIGH')) {
    return true;
  }
  if (p === 'CRITICAL' || p === 'HIGH') {
    return true;
  }

  // Explicitly reject P3, P4, Medium, Low
  return false;
}

export interface CloudWatchApprovalItem {
  id?: string; // incident number or unique id
  incidentNumber: string;
  sys_id?: string;
  priority: string;
  alarmName: string;
  resource: string;
  instanceId?: string;
  cpuPercent: string;
  timeReceived: string;
  timestampMs?: number;
  status: 'pending' | 'approved' | 'rejected' | 'remediating' | 'resolved';
  servicenowUrl?: string;
  short_description?: string;
  description?: string;
  rejectionReason?: string;
}

/**
 * Helper to extract alarm name and CPU percent from CloudWatch text
 */
export function extractCloudWatchDetails(text: string): {
  alarmName: string;
  instanceId: string;
  resource: string;
  cpuPercent: string;
} {
  const alarmMatch = text.match(/alarm\s*name[:\s]+([^\n,"]+)/i) ||
    text.match(/ALARM:\s*"([^"]+)"/i) ||
    text.match(/High-CPU[a-zA-Z0-9-_]*/i) ||
    text.match(/CloudWatch\s+Alarm[:\s]+([^\n,]+)/i);
  
  let alarmName = 'High-CPU-Utilization-Over-50';
  if (alarmMatch) {
    alarmName = (alarmMatch[1] || alarmMatch[0]).replace(/^(?:alarm\s*name[:\s]+|ALARM:\s*"?|CloudWatch\s+Alarm[:\s]+)/i, '').replace(/"$/, '').trim();
  }

  const instanceMatch = text.match(/i-[0-9a-fA-F]{8,17}/);
  const instanceId = instanceMatch ? instanceMatch[0] : 'i-08fd130ed7f937022';

  const cpuPctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const datapointMatch = text.match(/datapoints\s*\[(\d+(?:\.\d+)?)/i);
  let cpuPercent = '91.8%';
  if (cpuPctMatch) {
    cpuPercent = `${cpuPctMatch[1]}%`;
  } else if (datapointMatch) {
    const val = parseFloat(datapointMatch[1]);
    cpuPercent = `${val.toFixed(1)}%`;
  }

  return {
    alarmName,
    instanceId,
    resource: `agent-lnx-01 (${instanceId})`,
    cpuPercent,
  };
}
