/**
 * Shared TypeScript contracts for Module 2 – Bug Investigation.
 * Consumed by both apps/api and apps/web.
 */

export type IssueStatus = "open" | "closed" | "in_progress" | "investigated";

export type IssuePriority = "critical" | "high" | "medium" | "low";

export type InvestigationStageStatus = "pending" | "running" | "completed" | "failed";

export type InvestigationStageId =
  | "issue_retrieval"
  | "issue_understanding"
  | "repo_context_retrieval"
  | "relevant_code_identification"
  | "bug_analysis"
  | "root_cause_detection"
  | "evidence_validation"
  | "affected_module_identification"
  | "report_generation";

export interface GitHubIssueComment {
  id: string;
  issueId: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface GitHubIssue {
  id: string;
  number: number;
  title: string;
  description: string;
  repositoryId: string;
  repositoryName: string;
  githubUrl: string;
  author?: string;
  labels: string[];
  assignees: string[];
  priority: IssuePriority;
  status: IssueStatus;
  investigationStatus: "not_started" | "in_progress" | "completed" | "failed";
  errorLogs?: string;
  commentsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InvestigationStage {
  id: InvestigationStageId;
  name: string;
  description: string;
  status: InvestigationStageStatus;
  startedAt?: string;
  completedAt?: string;
  message?: string;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  stageId: InvestigationStageId;
  title: string;
  detail: string;
  type: "info" | "success" | "warning" | "error";
}

export interface CodeEvidence {
  id: string;
  filePath: string;
  functionName?: string;
  startLine: number;
  endLine: number;
  snippet: string;
  language: string;
  relevanceReason: string;
  isVerified: boolean;
}

export interface BugAnalysisReport {
  issueId: string;
  repositoryId: string;
  problemSummary: string;
  observedSymptoms: string[];
  technicalObservations: string[];
  relevantFiles: string[];
  relevantFunctions?: string[];
  codeEvidence: CodeEvidence[];
  aiHypotheses: {
    id: string;
    title: string;
    description: string;
    likelihood: "high" | "medium" | "low";
  }[];
  confidenceLevel: number;
  insufficientEvidence?: boolean;
  generatedAt: string;
}

export interface IssueInvestigation {
  id: string;
  issueId: string;
  repositoryId: string;
  status: "pending" | "running" | "completed" | "failed";
  progress: number;
  currentStage?: InvestigationStageId;
  stages: InvestigationStage[];
  timeline: TimelineEvent[];
  report?: BugAnalysisReport;
  errorMessage?: string;
  startedAt: string;
  completedAt?: string;
}

export type EvidenceVerificationStatus =
  | "verified"
  | "partially_verified"
  | "hypothesis_only"
  | "insufficient_evidence";

export interface RootCauseReport {
  id: string;
  issueId: string;
  repositoryId: string;
  summary: string;
  explanation: string;
  primaryFile: string;
  primaryFunction: string;
  howItOccurs: string;
  triggeringConditions: string[];
  confidenceLevel: number;
  evidenceVerificationStatus?: EvidenceVerificationStatus;
  insufficientEvidence?: boolean;
  evidence: CodeEvidence[];
  flow: {
    reportedIssue: string;
    symptoms: string[];
    relevantCode: string;
    rootCause: string;
  };
  generatedAt: string;
}

export type ImpactLevel = "high" | "medium" | "low";

export interface AffectedModule {
  id: string;
  name: string;
  filePath: string;
  description: string;
  whyAffected: string;
  impactLevel: ImpactLevel;
  dependencyType: "direct" | "indirect";
  relatedDependencies: string[];
  relatedFunctions: string[];
  evidence: string;
}

export interface ImpactGraphNode {
  id: string;
  label: string;
  filePath: string;
  impactLevel: ImpactLevel;
  isRootCause?: boolean;
}

export interface ImpactGraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: "imports" | "calls" | "depends_on";
}

export interface ImpactAnalysis {
  issueId: string;
  repositoryId: string;
  totalAffectedFiles: number;
  totalAffectedModules: number;
  directDependenciesCount: number;
  indirectDependenciesCount: number;
  modules: AffectedModule[];
  graphNodes: ImpactGraphNode[];
  graphEdges: ImpactGraphEdge[];
  generatedAt: string;
}
