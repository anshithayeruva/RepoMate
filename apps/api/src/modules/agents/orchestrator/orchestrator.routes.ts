import { Router } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler } from "../../../utils/async-handler";
import { orchestratorController } from "./orchestrator.controller";

export const orchestratorRouter = Router();

const workflowRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many orchestrator workflow requests. Please wait a minute.",
    },
  },
});

orchestratorRouter.get("/status", asyncHandler((req, res) => orchestratorController.getStatus(req, res)));
orchestratorRouter.get("/overview", asyncHandler((req, res) => orchestratorController.getOverview(req, res)));
orchestratorRouter.get(
  "/active-workflow",
  asyncHandler((req, res) => orchestratorController.getActiveWorkflow(req, res))
);
orchestratorRouter.get("/stream", asyncHandler((req, res) => orchestratorController.streamWorkflow(req, res)));

orchestratorRouter.post(
  "/workflows",
  workflowRateLimiter,
  asyncHandler((req, res) => orchestratorController.createWorkflow(req, res))
);
orchestratorRouter.get("/workflows", asyncHandler((req, res) => orchestratorController.listWorkflows(req, res)));
orchestratorRouter.get(
  "/workflows/:workflowId",
  asyncHandler((req, res) => orchestratorController.getWorkflow(req, res))
);
orchestratorRouter.get(
  "/workflows/:workflowId/progress",
  asyncHandler((req, res) => orchestratorController.getWorkflowProgress(req, res))
);
orchestratorRouter.get(
  "/workflows/:workflowId/stages",
  asyncHandler((req, res) => orchestratorController.getWorkflowStages(req, res))
);
orchestratorRouter.get(
  "/workflows/:workflowId/agents",
  asyncHandler((req, res) => orchestratorController.getWorkflowAgents(req, res))
);
orchestratorRouter.get(
  "/workflows/:workflowId/logs",
  asyncHandler((req, res) => orchestratorController.getWorkflowLogs(req, res))
);
orchestratorRouter.get(
  "/workflows/:workflowId/result",
  asyncHandler((req, res) => orchestratorController.getWorkflowResult(req, res))
);
orchestratorRouter.post(
  "/workflows/:workflowId/cancel",
  asyncHandler((req, res) => orchestratorController.cancelWorkflow(req, res))
);
orchestratorRouter.get(
  "/workflows/:workflowId/stream",
  asyncHandler((req, res) => orchestratorController.streamWorkflow(req, res))
);
