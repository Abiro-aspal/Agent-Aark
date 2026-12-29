import { Executor, RunbookExecutionResult, StepExecutionResult } from './types';
import { SimulatedExecutor } from './simulatedExecutor';
import { RemediationStep } from '@/types';

export * from './types';
export * from './simulatedExecutor';
export * from './awsSsmExecutor';

export class DisabledExecutor implements Executor {
  readonly mode = 'disabled' as const;

  async executeStep(step: RemediationStep): Promise<StepExecutionResult> {
    throw new Error('Live executor is disabled. Set EXECUTOR_MODE=simulated to test remediation.');
  }

  async executeRunbook(params: { runbookId: string; steps: RemediationStep[] }): Promise<RunbookExecutionResult> {
    throw new Error('Live executor is disabled. Set EXECUTOR_MODE=simulated to test remediation.');
  }

  async verifyExecution(params: { runbookId: string; steps: RemediationStep[] }): Promise<{ passed: boolean; message: string }> {
    return { passed: false, message: 'Executor is disabled.' };
  }
}

let activeExecutor: Executor | null = null;

export function getExecutor(): Executor {
  if (activeExecutor) return activeExecutor;

  const mode = process.env.EXECUTOR_MODE || 'simulated';
  if (mode === 'disabled') {
    activeExecutor = new DisabledExecutor();
  } else {
    activeExecutor = new SimulatedExecutor();
  }
  return activeExecutor;
}

export function setCustomExecutor(executor: Executor | null): void {
  activeExecutor = executor;
}
