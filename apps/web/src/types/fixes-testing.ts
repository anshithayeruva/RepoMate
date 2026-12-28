export type FixStatus = "idle" | "generating" | "proposed" | "approved" | "rejected" | "failed";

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

export interface ProposedFix {
  id: string;
  issueId: string;
  repositoryId: string;
  title: string;
  summary: string;
  explanation: string;
  confidenceLevel: number;
  status: FixStatus;
  progress: number;
  files: FixFileChange[];
  approval: FixApproval;
  createdAt: string;
  updatedAt: string;
}

export type TestCategory = "unit" | "regression" | "edge_case";

export interface GeneratedTest {
  id: string;
  fixId: string;
  issueId: string;
  name: string;
  description: string;
  category: TestCategory;
  expectedBehavior: string;
  filePath: string;
  framework: string;
  code: string;
  status: "generated" | "added_to_changes";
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
  status: "idle" | "running" | "completed" | "failed";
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
