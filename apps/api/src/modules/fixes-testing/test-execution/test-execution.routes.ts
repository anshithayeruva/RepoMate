import { Router } from "express";
import { asyncHandler } from "../../../utils/async-handler";
import { testExecutionController } from "./test-execution.controller";

export const testExecutionRouter = Router();

// Frontend-aligned routes
testExecutionRouter.get(
  "/executions",
  asyncHandler((req, res) => testExecutionController.listExecutions(req, res))
);
testExecutionRouter.post(
  "/executions/run",
  asyncHandler((req, res) => testExecutionController.executeTests(req, res))
);

// Section 8 REST contract routes
testExecutionRouter.post(
  "/fixes/:fixId/execute-tests",
  asyncHandler((req, res) => testExecutionController.executeTests(req, res))
);
testExecutionRouter.get(
  "/executions/:executionId",
  asyncHandler((req, res) => testExecutionController.getExecution(req, res))
);
testExecutionRouter.get(
  "/executions/:executionId/results",
  asyncHandler((req, res) => testExecutionController.getResults(req, res))
);
testExecutionRouter.get(
  "/executions/:executionId/logs",
  asyncHandler((req, res) => testExecutionController.getLogs(req, res))
);
testExecutionRouter.post(
  "/executions/:executionId/cancel",
  asyncHandler((req, res) => testExecutionController.cancelExecution(req, res))
);
testExecutionRouter.get(
  "/executions/:executionId/stream",
  asyncHandler((req, res) => testExecutionController.streamExecution(req, res))
);
