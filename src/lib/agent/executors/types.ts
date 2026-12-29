import { RemediationStep } from '@/types';

export interface StepExecutionResult {
  stepId: string;
  stepNumber: number;
  title: string;
  command?: string;
  output: string;
  success: boolean;
  error?: string;
  isSimulated: boolean;
  durationMs: number;
}

export interface RunbookExecutionResult {
  runbookId: string;
  totalSteps: number;
  stepsExecuted: StepExecutionResult[];
  success: boolean;
  failedStep?: StepExecutionResult;
  verificationPassed: boolean;
  verificationOutput: string;
  summary: string;
}

export interface Executor {
  readonly mode: 'simulated' | 'disabled';
  executeStep(step: RemediationStep): Promise<StepExecutionResult>;
  executeRunbook(params: {
    runbookId: string;
    steps: RemediationStep[];
  }): Promise<RunbookExecutionResult>;
  verifyExecution(params: {
    runbookId: string;
    steps: RemediationStep[];
  }): Promise<{ passed: boolean; message: string }>;
}
