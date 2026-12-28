/**
 * Shared TypeScript contracts for Module 3 – Fixes & Testing.
 * Consumed by both apps/api and apps/web.
 */

export type FixStatus =
  | "idle"
  | "generating"
  | "proposed"
  | "approved"
  | "rejected"
  | "applied"
  | "failed";

export interface DiffLine {
  type: "context" | "added" | "removed";
  oldLineNumber?: number;
  newLineNumber?: number;
  content: string;
}

export interface CodeDiff {
  filePath: string;
  language: string;
  additions: number;
  deletions: number;
  previousCode: string;
  proposedCode: string;
  unifiedDiff?: string;
  lines: DiffLine[];
}

export interface FixFileChange {
  id: string;
  filePath: string;
  changeType: "modified" | "added" | "deleted";
  summary: string;
  aiExplanation: string;
  diff: CodeDiff;
}

export interface FixApproval {
  status: "pending" | "approved" | "rejected";
  reviewedBy?: string;
  reviewedAt?: string;
  comment?: string;
  appliedByBackend: boolean;
}

export interface FixReview {
  id: string;
  fixId: string;
  decision: "pending" | "approved" | "rejected";
  reviewedBy: string;
  comment?: string;
  createdAt: string;
}

export interface ProposedFix {
  id: string;
  investigationId?: string;
  issueId: string;
  repositoryId: string;
  version?: number;
  title: string;
  summary: string;
  rootCauseSummary?: string;
  explanation: string;
  potentialRisks?: string[];
  confidenceLevel: number;
  status: FixStatus;
  progress: number;
  files: FixFileChange[];
  approval: FixApproval;
  createdAt: string;
  updatedAt: string;
}

export interface FixDiffResponse {
  fixId: string;
  files: Array<{
    fileId: string;
    filePath: string;
    status: "modified" | "added" | "deleted";
    additions: number;
    deletions: number;
    originalContent: string;
    proposedContent: string;
    unifiedDiff: string;
    lines: DiffLine[];
  }>;
  statistics: {
    totalFiles: number;
    additions: number;
    deletions: number;
  };
}

export type TestCategory = "unit" | "regression" | "edge_case";

export interface GeneratedTest {
  id: string;
  suiteId?: string;
  fixId: string;
  issueId: string;
  repositoryId?: string;
  name: string;
  description: string;
  category: TestCategory;
  targetFile?: string;
  expectedBehavior: string;
  filePath: string;
  framework: string;
  code: string;
  status: "generated" | "under_review" | "approved" | "added_to_changes";
  approved?: boolean;
}

export interface TestSuite {
  id: string;
  name: string;
  framework: string;
  filePath: string;
  testCount: number;
}

export type TestResultStatus = "pending" | "running" | "passed" | "failed" | "skipped";

export interface TestResult {
  id: string;
  name: string;
  status: TestResultStatus;
  durationMs: number;
  errorMessage?: string;
  stackTrace?: string;
}

export interface TestExecutionLog {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  message: string;
}

export interface TestExecution {
  id: string;
  fixId: string;
  suiteId: string;
  repositoryId: string;
  status: "idle" | "pending" | "running" | "completed" | "passed" | "failed" | "cancelled" | "timed_out";
  progress: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  durationMs: number;
  results: TestResult[];
  logs: TestExecutionLog[];
  startedAt: string;
  completedAt?: string;
}
