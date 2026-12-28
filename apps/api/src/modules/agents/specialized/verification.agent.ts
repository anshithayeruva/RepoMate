import type { RootCauseReport, TestExecution } from "@repomate/shared";
import type { VerificationResult } from "../orchestrator/orchestrator.types";
import { evaluateVerificationResult } from "../utils/result-validator";

export class VerificationAgent {
  public readonly agentId = "verification-agent";

  public async execute(input: {
    rootCause: RootCauseReport | null;
    hasProposedFix: boolean;
    fixApproved: boolean;
    testExecution: TestExecution | null;
  }): Promise<VerificationResult> {
    const hasVerifiedEvidence =
      Boolean(input.rootCause) &&
      !input.rootCause?.insufficientEvidence &&
      (input.rootCause?.evidence?.some((e) => e.isVerified) ?? false);

    return evaluateVerificationResult({
      hasVerifiedRootCauseEvidence: hasVerifiedEvidence,
      hasProposedFix: input.hasProposedFix,
      fixApproved: input.fixApproved,
      testExecution: input.testExecution,
    });
  }
}

export const verificationAgent = new VerificationAgent();
