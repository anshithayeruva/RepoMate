import { Annotation } from "@langchain/langgraph";
import type { GeneratedTest, ProposedFix, TestExecution } from "@repomate/shared";

export type FixesTestingStageKey =
  | "investigation_retrieval"
  | "repository_context_retrieval"
  | "fix_generation"
  | "patch_validation"
  | "diff_generation"
  | "human_review"
  | "test_generation"
  | "test_validation"
  | "human_test_approval"
  | "isolated_test_execution"
  | "test_result_analysis"
  | "final_verification_report";

export const FIXES_TESTING_STAGES: FixesTestingStageKey[] = [
  "investigation_retrieval",
  "repository_context_retrieval",
  "fix_generation",
  "patch_validation",
  "diff_generation",
  "human_review",
  "test_generation",
  "test_validation",
  "human_test_approval",
  "isolated_test_execution",
  "test_result_analysis",
  "final_verification_report",
];

export const FixesTestingGraphAnnotation = Annotation.Root({
  investigationId: Annotation<string>(),
  repositoryId: Annotation<string>(),
  issueId: Annotation<string>(),
  currentStage: Annotation<FixesTestingStageKey>(),
  progress: Annotation<number>(),
  proposedFix: Annotation<ProposedFix | null>(),
  generatedTests: Annotation<GeneratedTest[]>(),
  execution: Annotation<TestExecution | null>(),
  awaitingHumanApproval: Annotation<boolean>(),
  errorMessage: Annotation<string | null>(),
});

export type FixesTestingGraphState = typeof FixesTestingGraphAnnotation.State;
