import { RemediationStep } from '@/types';
import { Executor, RunbookExecutionResult, StepExecutionResult } from './types';

export class SimulatedExecutor implements Executor {
  readonly mode = 'simulated' as const;

  private injectedStepFailures = new Map<string | number, string>();
  private injectedVerificationFailureMessage: string | null = null;

  /**
   * Injects a failure for a specific step number/title or any step (used by tests)
   */
  public injectFailure(stepNumberOrTitleOrMsg: number | string, errorMessage?: string): void {
    if (typeof stepNumberOrTitleOrMsg === 'number') {
      this.injectedStepFailures.set(stepNumberOrTitleOrMsg, errorMessage || 'Simulated step failure');
    } else if (errorMessage !== undefined) {
      this.injectedStepFailures.set(stepNumberOrTitleOrMsg, errorMessage);
    } else {
      this.injectedStepFailures.set('__all__', stepNumberOrTitleOrMsg);
    }
  }

  /**
   * Injects a verification failure (used by tests)
   */
  public injectVerificationFailure(message = 'Simulated post-execution health verification failed'): void {
    this.injectedVerificationFailureMessage = message;
  }

  /**
   * Clears any test-injected failures
   */
  public clearInjectedFailures(): void {
    this.injectedStepFailures.clear();
    this.injectedVerificationFailureMessage = null;
  }

  public async executeStep(step: RemediationStep): Promise<StepExecutionResult> {
    const startTime = Date.now();

    // Check if failure is injected for this step
    const injectedError =
      this.injectedStepFailures.get('__all__') ||
      this.injectedStepFailures.get(step.stepNumber) ||
      this.injectedStepFailures.get(step.id) ||
      (step.title && this.injectedStepFailures.get(step.title));

    if (injectedError) {
      return {
        stepId: step.id,
        stepNumber: step.stepNumber,
        title: step.title,
        command: step.command,
        output: `[Simulation Mode] Step execution failed: ${injectedError}`,
        success: false,
        error: injectedError,
        isSimulated: true,
        durationMs: Date.now() - startTime,
      };
    }

    const output = step.expectedOutput
      ? `[Simulation Mode] ${step.expectedOutput}`
      : `[Simulation Mode] Executed "${step.command || step.title}". Exit code: 0. State verified.`;

    return {
      stepId: step.id,
      stepNumber: step.stepNumber,
      title: step.title,
      command: step.command,
      output,
      success: true,
      isSimulated: true,
      durationMs: Date.now() - startTime,
    };
  }

  public async verifyExecution(params: {
    runbookId: string;
    steps: RemediationStep[];
  }): Promise<{ passed: boolean; message: string }> {
    if (this.injectedVerificationFailureMessage) {
      return {
        passed: false,
        message: `[Simulation Mode] Verification check failed for ${params.runbookId}: ${this.injectedVerificationFailureMessage}`,
      };
    }

    return {
      passed: true,
      message: `[Simulation Mode] Service telemetry, endpoint health, and error budgets confirmed stable following ${params.runbookId} remediation.`,
    };
  }

  public async executeRunbook(params: {
    runbookId: string;
    steps: RemediationStep[];
  }): Promise<RunbookExecutionResult> {
    const stepsExecuted: StepExecutionResult[] = [];
    let failedStep: StepExecutionResult | undefined;

    for (const step of params.steps) {
      const result = await this.executeStep(step);
      stepsExecuted.push(result);
      if (!result.success) {
        failedStep = result;
        break;
      }
    }

    const stepsSucceeded = !failedStep && stepsExecuted.length === params.steps.length;
    let verificationPassed = false;
    let verificationOutput = '';

    if (stepsSucceeded) {
      const verification = await this.verifyExecution(params);
      verificationPassed = verification.passed;
      verificationOutput = verification.message;
    } else {
      verificationOutput = `[Simulation Mode] Verification skipped due to failed step ${failedStep?.stepNumber || 'unknown'}.`;
    }

    const success = stepsSucceeded && verificationPassed;
    const summary = success
      ? `[Simulation Mode] All ${params.steps.length} steps in ${params.runbookId} executed and verified successfully.`
      : `[Simulation Mode] Runbook ${params.runbookId} execution halted: ${failedStep?.error || verificationOutput}`;

    return {
      runbookId: params.runbookId,
      totalSteps: params.steps.length,
      stepsExecuted,
      success,
      failedStep,
      verificationPassed,
      verificationOutput,
      summary,
    };
  }
}
