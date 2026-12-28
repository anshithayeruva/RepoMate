import type { TestExecution, VerificationResult } from "../orchestrator/orchestrator.types";

/**
 * Evaluates verification strictly from code evidence and actual test execution results.
 * Never marks a fix verified solely from an LLM claim.
 */
export function evaluateVerificationResult(params: {
  hasVerifiedRootCauseEvidence: boolean;
  hasProposedFix: boolean;
  fixApproved: boolean;
  testExecution: TestExecution | null;
}): VerificationResult {
  const unresolvedIssues: string[] = [];

  if (!params.hasVerifiedRootCauseEvidence) {
    unresolvedIssues.push("Root cause lacks sufficient verified source code evidence.");
  }

  if (!params.hasProposedFix) {
    unresolvedIssues.push("No validated code fix proposal was generated.");
  }

  if (!params.fixApproved) {
    unresolvedIssues.push("Proposed fix is awaiting explicit human approval before test execution.");
  }

  if (!params.testExecution) {
    unresolvedIssues.push("Isolated sandbox test execution has not run yet.");
  } else if (params.testExecution.status === "failed" || params.testExecution.failedTests > 0) {
    unresolvedIssues.push(
      `Test execution failed (${params.testExecution.failedTests}/${params.testExecution.totalTests} failing).`
    );
  } else if (params.testExecution.status === "timed_out" || params.testExecution.status === "cancelled") {
    unresolvedIssues.push(`Test execution ended with status "${params.testExecution.status}".`);
  }

  const verified =
    params.hasVerifiedRootCauseEvidence &&
    params.hasProposedFix &&
    params.fixApproved &&
    params.testExecution !== null &&
    (params.testExecution.status === "completed" || params.testExecution.status === "passed") &&
    params.testExecution.failedTests === 0;

  const summary = verified
    ? `Verified: fix addresses root cause with ${params.testExecution?.passedTests ?? 0} passing sandbox test(s).`
    : `Not yet verified: ${unresolvedIssues[0] ?? "Pending required checks."}`;

  return {
    verified,
    summary,
    unresolvedIssues,
  };
}
