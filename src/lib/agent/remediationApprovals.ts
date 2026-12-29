import crypto, { createHash } from 'node:crypto';
import { consumeSharedApproval, storeSharedApproval } from '@/lib/sharedRedis';

const APPROVAL_TTL_MS = 5 * 60 * 1000;

export interface RemediationApproval {
  id: string;
  recordNumber: string;
  pid: string;
  instanceId: string;
  expiresAt: number;
}

const pendingApprovals = new Map<string, RemediationApproval>();

function approvalKey(id: string): string {
  return createHash('sha256').update(id).digest('hex');
}

function isRemediationApproval(value: unknown): value is RemediationApproval {
  if (!value || typeof value !== 'object') return false;
  const approval = value as Record<string, unknown>;
  return typeof approval.id === 'string' &&
    typeof approval.recordNumber === 'string' &&
    typeof approval.pid === 'string' &&
    typeof approval.instanceId === 'string' &&
    typeof approval.expiresAt === 'number';
}

export async function createRemediationApproval(
  input: Omit<RemediationApproval, 'id' | 'expiresAt'>,
): Promise<RemediationApproval> {
  const approval: RemediationApproval = {
    ...input,
    id: crypto.randomBytes(32).toString('base64url'),
    expiresAt: Date.now() + APPROVAL_TTL_MS,
  };
  for (const [id, pending] of pendingApprovals) {
    if (pending.expiresAt <= Date.now()) pendingApprovals.delete(id);
  }
  const stored = await storeSharedApproval(
    approvalKey(approval.id),
    JSON.stringify(approval),
    APPROVAL_TTL_MS,
  );
  if (stored === false) throw new Error('Unable to create a unique remediation approval.');
  if (stored === undefined) pendingApprovals.set(approval.id, approval);
  return approval;
}

export async function consumeRemediationApproval(
  id: string,
  recordNumber: string,
): Promise<RemediationApproval | null> {
  const stored = await consumeSharedApproval(approvalKey(id), recordNumber);
  if (stored !== undefined) {
    if (!stored) return null;
    let approval: unknown;
    try {
      approval = JSON.parse(stored);
    } catch (error) {
      throw new Error('Stored remediation approval is invalid.', { cause: error });
    }
    if (!isRemediationApproval(approval) || approval.id !== id ||
        approval.recordNumber !== recordNumber || approval.expiresAt <= Date.now()) {
      throw new Error('Stored remediation approval failed integrity validation.');
    }
    return approval;
  }

  const approval = pendingApprovals.get(id);
  if (!approval) return null;
  if (approval.expiresAt < Date.now()) {
    pendingApprovals.delete(id);
    return null;
  }
  if (approval.recordNumber !== recordNumber) return null;
  pendingApprovals.delete(id);
  return approval;
}

export function clearRemediationApprovals(): void {
  pendingApprovals.clear();
}
