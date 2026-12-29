/**
 * In-memory store for high-risk operations awaiting human approval.
 */

export interface PendingApproval {
  approvalId: string;
  tool: string;
  args: unknown;
  recordNumber?: string;
  createdAt: string;
  status: 'pending_approval' | 'approved' | 'rejected';
}

const approvalsStore = new Map<string, PendingApproval>();

export function recordPendingApproval(params: {
  tool: string;
  args: unknown;
  recordNumber?: string;
}): PendingApproval {
  const approvalId = `appr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const approval: PendingApproval = {
    approvalId,
    tool: params.tool,
    args: params.args,
    recordNumber: params.recordNumber,
    createdAt: new Date().toISOString(),
    status: 'pending_approval',
  };
  approvalsStore.set(approvalId, approval);
  return approval;
}

export function getPendingApprovals(): PendingApproval[] {
  return Array.from(approvalsStore.values());
}

export function getApproval(id: string): PendingApproval | undefined {
  return approvalsStore.get(id);
}

export function updateApprovalStatus(
  id: string,
  status: 'approved' | 'rejected'
): PendingApproval | undefined {
  const item = approvalsStore.get(id);
  if (!item) return undefined;
  item.status = status;
  return item;
}

export function clearApprovals(): void {
  approvalsStore.clear();
}
