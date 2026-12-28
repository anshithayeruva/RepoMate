import type {
  AffectedModule,
  BugAnalysisReport,
  GeneratedTest,
  GitHubIssue,
  ProposedFix,
  Repository,
  RootCauseReport,
  StructureAnalysis,
  TestExecution,
} from "@repomate/shared";

export interface RepositoryContextPayload {
  repository: Repository;
  structure: StructureAnalysis;
  fileCount: number;
}

export interface IssueContextPayload {
  issue: GitHubIssue;
  investigationId: string;
  analysisReport?: BugAnalysisReport;
}

export interface CodeAnalysisPayload {
  relevantFiles: string[];
  symbolsCount: number;
  dependencyCount: number;
}

export interface VerificationResult {
  verified: boolean;
  summary: string;
  unresolvedIssues: string[];
}

export type {
  AffectedModule,
  GeneratedTest,
  ProposedFix,
  RootCauseReport,
  TestExecution,
};
