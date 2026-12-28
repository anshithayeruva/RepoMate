import { Router } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler } from "../../utils/async-handler";
import { fixRouter } from "./fix-generation/fix.routes";
import { fixesTestingController } from "./fixes-testing.controller";
import { testExecutionRouter } from "./test-execution/test-execution.routes";
import { testGenerationRouter } from "./test-generation/test-generation.routes";

export const fixesTestingRouter = Router();

const aiAndSandboxRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many fix/test generation or execution requests. Please wait a minute.",
    },
  },
});

fixesTestingRouter.post(
  "/fixes/generate",
  aiAndSandboxRateLimiter,
  (req, _res, next) => next()
);
fixesTestingRouter.post(
  "/investigations/:investigationId/generate-fix",
  aiAndSandboxRateLimiter,
  (req, _res, next) => next()
);
fixesTestingRouter.post(
  "/executions/run",
  aiAndSandboxRateLimiter,
  (req, _res, next) => next()
);
fixesTestingRouter.post(
  "/fixes/:fixId/execute-tests",
  aiAndSandboxRateLimiter,
  (req, _res, next) => next()
);

fixesTestingRouter.post(
  "/investigations/:investigationId/workflow",
  aiAndSandboxRateLimiter,
  asyncHandler((req, res) => fixesTestingController.runWorkflow(req, res))
);

fixesTestingRouter.use(fixRouter);
fixesTestingRouter.use(testGenerationRouter);
fixesTestingRouter.use(testExecutionRouter);
