import { Annotation } from "@langchain/langgraph";
import type {
  AffectedModule,
  CodeEvidence,
  EvidenceVerificationStatus,
  ImpactGraphEdge,
  ImpactGraphNode,
  InvestigationStageId,
  TimelineEvent,
} from "@repomate/shared";
import type {
  LlmAnalysisOutput,
  LlmRootCauseOutput,
  ParsedIssueSignals,
  RetrievedBugContext,
} from "../analysis/analysis.types";

export const INVESTIGATION_STAGE_DEFINITIONS: Array<{
  id: InvestigationStageId;
  name: string;
  description: string;
}> = [
  {
    id: "issue_retrieval",
    name: "Issue Retrieval",
    description: "Load GitHub issue metadata, labels, and discussion comments.",
  },
  {
    id: "issue_understanding",
    name: "Issue Understanding",
    description: "Extract reported symptoms, error logs, and code signals.",
  },
  {
    id: "repo_context_retrieval",
    name: "Repository Context Retrieval",
    description: "Query Module 1 semantic search and indexed repository structure.",
  },
  {
    id: "relevant_code_identification",
    name: "Relevant Code Identification",
    description: "Identify candidate files, functions, and line ranges.",
  },
  {
    id: "bug_analysis",
    name: "Bug Analysis",
    description: "Analyze retrieved code snippets and generate structured observations.",
  },
  {
    id: "root_cause_detection",
    name: "Root Cause Detection",
    description: "Determine the most likely root cause and triggering conditions.",
  },
  {
    id: "evidence_validation",
    name: "Evidence Validation",
    description: "Verify all cited files, symbols, and line numbers against indexed source.",
  },
  {
    id: "affected_module_identification",
    name: "Affected Module Identification",
    description: "Traverse Module 1 dependency graph to identify potential downstream impact.",
  },
  {
    id: "report_generation",
    name: "Report Generation",
    description: "Persist analysis, root cause, and impact reports to PostgreSQL.",
  },
];

export const InvestigationGraphAnnotation = Annotation.Root({
  investigationId: Annotation<string>(),
  issueId: Annotation<string>(),
  repositoryId: Annotation<string>(),
  issueTitle: Annotation<string>(),
  issueDescription: Annotation<string>(),
  issueLabels: Annotation<string[]>(),
  issueErrorLogs: Annotation<string | undefined>(),
  comments: Annotation<Array<{ author: string; body: string }>>(),
  signals: Annotation<ParsedIssueSignals | null>(),
  context: Annotation<RetrievedBugContext | null>(),
  candidateFiles: Annotation<string[]>(),
  analysis: Annotation<LlmAnalysisOutput | null>(),
  analysisEvidence: Annotation<CodeEvidence[]>(),
  rootCause: Annotation<LlmRootCauseOutput | null>(),
  verifiedRootCauseEvidence: Annotation<CodeEvidence[]>(),
  evidenceStatus: Annotation<EvidenceVerificationStatus>(),
  affectedModules: Annotation<AffectedModule[]>(),
  impactGraphNodes: Annotation<ImpactGraphNode[]>(),
  impactGraphEdges: Annotation<ImpactGraphEdge[]>(),
  timeline: Annotation<TimelineEvent[]>(),
  failedStage: Annotation<InvestigationStageId | null>(),
  errorMessage: Annotation<string | null>(),
});

export type InvestigationGraphState = typeof InvestigationGraphAnnotation.State;
