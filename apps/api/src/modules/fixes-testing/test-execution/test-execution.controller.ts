import type { Request, Response } from "express";
import { executeTestsBodySchema } from "@repomate/shared";
import { testExecutionService } from "./test-execution.service";

export class TestExecutionController {
  public async listExecutions(req: Request, res: Response): Promise<void> {
    const fixId = typeof req.query.fixId === "string" ? req.query.fixId : undefined;
    const executions = await testExecutionService.listExecutions(fixId);
    res.json(executions);
  }

  public async executeTests(req: Request, res: Response): Promise<void> {
    const body = executeTestsBodySchema.parse(req.body ?? {});
    const fixId = req.params.fixId ? String(req.params.fixId) : body.fixId ?? "";
    const execution = await testExecutionService.startExecution({
      fixId,
      suiteId: body.suiteId,
      repositoryId: body.repositoryId,
      failedOnly: body.failedOnly,
    });
    res.status(202).json(execution);
  }

  public async getExecution(req: Request, res: Response): Promise<void> {
    const executionId = String(req.params.executionId);
    const execution = await testExecutionService.getExecutionById(executionId);
    res.json(execution);
  }

  public async getResults(req: Request, res: Response): Promise<void> {
    const executionId = String(req.params.executionId);
    const results = await testExecutionService.getExecutionResults(executionId);
    res.json(results);
  }

  public async getLogs(req: Request, res: Response): Promise<void> {
    const executionId = String(req.params.executionId);
    const logs = await testExecutionService.getExecutionLogs(executionId);
    res.json(logs);
  }

  public async cancelExecution(req: Request, res: Response): Promise<void> {
    const executionId = String(req.params.executionId);
    const execution = await testExecutionService.cancelExecution(executionId);
    res.json(execution);
  }

  public async streamExecution(req: Request, res: Response): Promise<void> {
    const executionId = String(req.params.executionId);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendSnapshot = (payload: unknown): void => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const current = await testExecutionService.getExecutionById(executionId);
      sendSnapshot(current);
      if (["completed", "passed", "failed", "cancelled", "timed_out"].includes(current.status)) {
        res.end();
        return;
      }
    } catch {
      // Execution may not exist yet
    }

    const unsubscribe = testExecutionService.subscribe(executionId, (payload) => {
      sendSnapshot(payload);
      if (["completed", "passed", "failed", "cancelled", "timed_out"].includes(payload.status)) {
        unsubscribe();
        res.end();
      }
    });

    req.on("close", () => {
      unsubscribe();
      res.end();
    });
  }
}

export const testExecutionController = new TestExecutionController();
