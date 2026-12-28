import type { TestExecution, TestExecutionLog, TestResult } from "@repomate/shared";

export interface DockerRunOptions {
  containerName: string;
  workspaceDir: string;
  framework: string;
  testFilePaths: string[];
  timeoutMs?: number;
}

export interface DockerRunResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  cancelled: boolean;
  durationMs: number;
  dockerUnavailable?: boolean;
}

export type { TestExecution, TestExecutionLog, TestResult };
