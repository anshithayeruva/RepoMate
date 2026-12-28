import { EventEmitter } from "events";
import { prisma } from "@repomate/database";
import type { TestExecution, TestExecutionLog, TestResult } from "@repomate/shared";
import { BadRequestError, ConflictError, NotFoundError } from "../../../utils/errors";
import { logger } from "../../../utils/logger";
import { sanitizeExecutionError } from "../utils/error-handler";
import { parseTestRunnerOutput } from "../utils/test-result-parser";
import { dockerRunnerService } from "./docker-runner.service";
import { sandboxService } from "./sandbox.service";

const MAX_CONCURRENT_EXECUTIONS = 2;

function mapDbExecutionToDto(row: {
  id: string;
  fixId: string;
  suiteId: string;
  repositoryId: string;
  status: string;
  progress: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  durationMs: number;
  startedAt: Date;
  completedAt: Date | null;
  results: Array<{
    id: string;
    name: string;
    status: string;
    durationMs: number;
    errorMessage: string | null;
    stackTrace: string | null;
  }>;
  logs: Array<{
    id: string;
    timestamp: string;
    level: string;
    message: string;
  }>;
}): TestExecution {
  return {
    id: row.id,
    fixId: row.fixId,
    suiteId: row.suiteId,
    repositoryId: row.repositoryId,
    status: row.status as TestExecution["status"],
    progress: row.progress,
    totalTests: row.totalTests,
    passedTests: row.passedTests,
    failedTests: row.failedTests,
    skippedTests: row.skippedTests,
    durationMs: row.durationMs,
    results: row.results.map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status as TestResult["status"],
      durationMs: r.durationMs,
      errorMessage: r.errorMessage ?? undefined,
      stackTrace: r.stackTrace ?? undefined,
    })),
    logs: row.logs.map((l) => ({
      id: l.id,
      timestamp: l.timestamp,
      level: l.level as TestExecutionLog["level"],
      message: l.message,
    })),
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : undefined,
  };
}

export class TestExecutionService {
  private readonly emitter = new EventEmitter();
  private readonly activeExecutions = new Set<string>();

  constructor() {
    this.emitter.setMaxListeners(100);
  }

  public subscribe(
    executionId: string,
    listener: (payload: TestExecution) => void
  ): () => void {
    const channel = `execution:${executionId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  private async emitUpdate(executionId: string): Promise<void> {
    try {
      const dto = await this.getExecutionById(executionId);
      this.emitter.emit(`execution:${executionId}`, dto);
    } catch {
      // ignore
    }
  }

  private async appendLog(
    executionId: string,
    level: TestExecutionLog["level"],
    message: string
  ): Promise<void> {
    await prisma.testExecutionLog.create({
      data: {
        executionId,
        timestamp: new Date().toISOString().slice(11, 19),
        level,
        message,
      },
    });
  }

  public async listExecutions(fixId?: string): Promise<TestExecution[]> {
    const rows = await prisma.testExecution.findMany({
      where: fixId ? { fixId } : undefined,
      include: {
        results: true,
        logs: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { startedAt: "desc" },
      take: 25,
    });

    return rows.map(mapDbExecutionToDto);
  }

  public async getExecutionById(executionId: string): Promise<TestExecution> {
    const row = await prisma.testExecution.findUnique({
      where: { id: executionId },
      include: {
        results: true,
        logs: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!row) {
      throw new NotFoundError(`Test execution "${executionId}" not found`);
    }

    return mapDbExecutionToDto(row);
  }

  public async getExecutionResults(executionId: string): Promise<TestResult[]> {
    const exec = await this.getExecutionById(executionId);
    return exec.results;
  }

  public async getExecutionLogs(executionId: string): Promise<TestExecutionLog[]> {
    const exec = await this.getExecutionById(executionId);
    return exec.logs;
  }

  public async cancelExecution(executionId: string): Promise<TestExecution> {
    const exec = await prisma.testExecution.findUnique({ where: { id: executionId } });
    if (!exec) {
      throw new NotFoundError(`Test execution "${executionId}" not found`);
    }

    if (exec.containerId) {
      await dockerRunnerService.cancelExecution(exec.containerId);
    }

    await prisma.testExecution.update({
      where: { id: executionId },
      data: {
        cancelled: true,
        status: "cancelled",
        completedAt: new Date(),
      },
    });
    await this.appendLog(executionId, "warn", "Test execution cancelled by user.");
    await this.emitUpdate(executionId);

    return this.getExecutionById(executionId);
  }

  public async startExecution(params: {
    fixId: string;
    suiteId?: string;
    repositoryId?: string;
    failedOnly?: boolean;
  }): Promise<TestExecution> {
    if (this.activeExecutions.size >= MAX_CONCURRENT_EXECUTIONS) {
      throw new ConflictError("Maximum concurrent sandbox test executions reached. Try again shortly.");
    }

    const fix = await prisma.proposedFix.findUnique({
      where: { id: params.fixId },
      include: { files: true },
    });

    if (!fix) {
      throw new NotFoundError(`Proposed fix "${params.fixId}" not found`);
    }

    if (fix.approvalStatus === "rejected") {
      throw new BadRequestError("Rejected fixes cannot be executed.");
    }

    if (fix.approvalStatus !== "approved") {
      throw new BadRequestError("Fix must be explicitly approved before executing tests.");
    }

    let suite = params.suiteId
      ? await prisma.testSuite.findUnique({ where: { id: params.suiteId } })
      : await prisma.testSuite.findFirst({
          where: { fixId: fix.id },
          orderBy: { createdAt: "desc" },
        });

    if (!suite) {
      suite = await prisma.testSuite.create({
        data: {
          repositoryId: fix.repositoryId,
          investigationId: fix.investigationId,
          fixId: fix.id,
          name: "Generated Regression Suite",
          framework: "node:test",
          filePath: "tests/regression.test.js",
          testCount: 0,
        },
      });
    }

    const containerName = `repomate-exec-${Date.now().toString(36)}`;
    const execution = await prisma.testExecution.create({
      data: {
        fixId: fix.id,
        suiteId: suite.id,
        repositoryId: params.repositoryId ?? fix.repositoryId,
        status: "running",
        progress: 10,
        containerId: containerName,
      },
      include: {
        results: true,
        logs: true,
      },
    });

    await this.appendLog(execution.id, "info", `Prepared isolated sandbox execution (${containerName}).`);
    this.activeExecutions.add(execution.id);

    void this.runSandboxPipeline(execution.id, containerName, fix, suite.framework).finally(() => {
      this.activeExecutions.delete(execution.id);
    });

    return this.getExecutionById(execution.id);
  }

  private async runSandboxPipeline(
    executionId: string,
    containerName: string,
    fix: {
      id: string;
      repositoryId: string;
      files: Array<{ filePath: string; changeType: string; proposedCode: string }>;
    },
    framework: string
  ): Promise<void> {
    let workspaceDir = "";

    try {
      const [repoFiles, generatedTests] = await Promise.all([
        prisma.indexedFile.findMany({
          where: { repositoryId: fix.repositoryId },
          select: { path: true, content: true },
        }),
        prisma.generatedTest.findMany({
          where: { fixId: fix.id },
          select: { filePath: true, code: true, framework: true },
        }),
      ]);

      await prisma.testExecution.update({
        where: { id: executionId },
        data: { progress: 30 },
      });
      await this.appendLog(executionId, "info", "Building temporary sandbox workspace with approved patch...");
      await this.emitUpdate(executionId);

      workspaceDir = await sandboxService.prepareWorkspace({
        executionId,
        repoFiles,
        fixChanges: fix.files,
        testFiles: generatedTests.map((t) => ({ filePath: t.filePath, code: t.code })),
      });

      const testPaths = Array.from(new Set(generatedTests.map((t) => t.filePath)));
      const effectiveFramework = generatedTests[0]?.framework ?? framework;

      await prisma.testExecution.update({
        where: { id: executionId },
        data: { progress: 55 },
      });
      await this.appendLog(
        executionId,
        "info",
        `Starting isolated Docker container (${effectiveFramework}, network=none, 512m RAM)...`
      );
      await this.emitUpdate(executionId);

      const runResult = await dockerRunnerService.runInContainer({
        containerName,
        workspaceDir,
        framework: effectiveFramework,
        testFilePaths: testPaths,
        timeoutMs: 60_000,
      });

      if (runResult.cancelled) {
        await prisma.testExecution.update({
          where: { id: executionId },
          data: {
            status: "cancelled",
            progress: 100,
            durationMs: runResult.durationMs,
            stdout: runResult.stdout,
            stderr: runResult.stderr,
            completedAt: new Date(),
          },
        });
        await this.emitUpdate(executionId);
        return;
      }

      if (runResult.timedOut) {
        await prisma.testExecution.update({
          where: { id: executionId },
          data: {
            status: "timed_out",
            progress: 100,
            durationMs: runResult.durationMs,
            stdout: runResult.stdout,
            stderr: runResult.stderr,
            completedAt: new Date(),
          },
        });
        await this.appendLog(executionId, "error", "Sandbox container timed out after 60s.");
        await this.emitUpdate(executionId);
        return;
      }

      const parsed = parseTestRunnerOutput(
        effectiveFramework,
        runResult.stdout,
        runResult.stderr,
        runResult.exitCode
      );

      if (parsed.results.length > 0) {
        await prisma.testResult.createMany({
          data: parsed.results.map((r) => ({
            executionId,
            name: r.name,
            status: r.status,
            durationMs: r.durationMs,
            errorMessage: r.errorMessage ?? null,
            stackTrace: r.stackTrace ?? null,
          })),
        });
      }

      const finalStatus =
        runResult.dockerUnavailable || runResult.exitCode !== 0 || parsed.failedTests > 0
          ? "failed"
          : "completed";

      await this.appendLog(
        executionId,
        finalStatus === "completed" ? "success" : "error",
        runResult.dockerUnavailable
          ? runResult.stderr
          : `Execution finished (${parsed.passedTests}/${parsed.totalTests} passed in ${runResult.durationMs}ms).`
      );

      await prisma.testExecution.update({
        where: { id: executionId },
        data: {
          status: finalStatus,
          progress: 100,
          totalTests: parsed.totalTests,
          passedTests: parsed.passedTests,
          failedTests: parsed.failedTests,
          skippedTests: parsed.skippedTests,
          durationMs: runResult.durationMs,
          stdout: runResult.stdout,
          stderr: runResult.stderr,
          completedAt: new Date(),
        },
      });

      await this.emitUpdate(executionId);
    } catch (err) {
      const safeErr = sanitizeExecutionError(err);
      logger.error("Sandbox test execution error", { executionId, error: safeErr });
      await this.appendLog(executionId, "error", safeErr);
      await prisma.testExecution.update({
        where: { id: executionId },
        data: {
          status: "failed",
          progress: 100,
          stderr: safeErr,
          completedAt: new Date(),
        },
      });
      await this.emitUpdate(executionId);
    } finally {
      await sandboxService.cleanupWorkspace(workspaceDir);
    }
  }
}

export const testExecutionService = new TestExecutionService();
