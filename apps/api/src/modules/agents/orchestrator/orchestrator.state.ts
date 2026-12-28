import { Annotation } from "@langchain/langgraph";
import type {
  GeneratedTest,
  ImpactAnalysis,
  ProposedFix,
  RootCauseReport,
  TestExecution,
  WorkflowLog,
  WorkflowResult,
  WorkflowStatus,
} from "@repomate/shared";
import type {
  CodeAnalysisPayload,
  IssueContextPayload,
  RepositoryContextPayload,
  VerificationResult,
} from "./orchestrator.types";

export const WORKFLOW_STAGE_DEFINITIONS = [
  { sequence: 1, name: "Repository Context Retrieval", agentId: "repository-agent", agentName: "Repository Agent" },
  { sequence: 2, name: "Issue Understanding", agentId: "bug-investigation-agent", agentName: "Bug Investigation Agent" },
  { sequence: 3, name: "Code Analysis", agentId: "code-analysis-agent", agentName: "Code Analysis Agent" },
  { sequence: 4, name: "Root Cause Detection", agentId: "root-cause-agent", agentName: "Root Cause Agent" },
  { sequence: 5, name: "Affected Module Identification", agentId: "impact-analysis-agent", agentName: "Impact Analysis Agent" },
  { sequence: 6, name: "Fix Generation", agentId: "fix-generation-agent", agentName: "Fix Generation Agent" },
  { sequence: 7, name: "Test Generation", agentId: "test-generation-agent", agentName: "Test Generation Agent" },
  { sequence: 8, name: "Test Execution", agentId: "test-execution-agent", agentName: "Test Execution Agent" },
  { sequence: 9, name: "Final Verification", agentId: "verification-agent", agentName: "Verification Agent" },
] as const;

export const OrchestratorGraphAnnotation = Annotation.Root({
  workflowId: Annotation<string>(),
  repositoryId: Annotation<string>(),
  investigationId: Annotation<string>(),
  issueId: Annotation<string>(),
  repositoryContext: Annotation<RepositoryContextPayload | null>(),
  issueContext: Annotation<IssueContextPayload | null>(),
  codeAnalysis: Annotation<CodeAnalysisPayload | null>(),
  rootCause: Annotation<RootCauseReport | null>(),
  affectedModules: Annotation<ImpactAnalysis | null>(),
  proposedFix: Annotation<ProposedFix | null>(),
  generatedTests: Annotation<GeneratedTest[]>(),
  testExecution: Annotation<TestExecution | null>(),
  verificationResult: Annotation<VerificationResult | null>(),
  currentStage: Annotation<string>(),
  completedStages: Annotation<string[]>(),
  failedStages: Annotation<string[]>(),
  assignedAgents: Annotation<string[]>(),
  executionStatus: Annotation<WorkflowStatus>(),
  logs: Annotation<WorkflowLog[]>(),
  errors: Annotation<string[]>(),
  finalResult: Annotation<WorkflowResult | null>(),
});

export type OrchestratorGraphState = typeof OrchestratorGraphAnnotation.State;
