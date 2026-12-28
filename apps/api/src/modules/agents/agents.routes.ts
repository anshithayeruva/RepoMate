import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { agentsController } from "./agents.controller";
import { orchestratorRouter } from "./orchestrator/orchestrator.routes";

export const agentsRouter = Router();

agentsRouter.use("/orchestrator", orchestratorRouter);
agentsRouter.use("/", orchestratorRouter);

agentsRouter.get("/", asyncHandler((req, res) => agentsController.listAgents(req, res)));
agentsRouter.get("/activities", asyncHandler((req, res) => agentsController.getAgentActivities(req, res)));
agentsRouter.get("/:agentId", asyncHandler((req, res) => agentsController.getAgent(req, res)));
agentsRouter.get("/:agentId/status", asyncHandler((req, res) => agentsController.getAgentStatus(req, res)));
agentsRouter.patch("/:agentId/status", asyncHandler((req, res) => agentsController.toggleAgent(req, res)));
agentsRouter.get("/:agentId/executions", asyncHandler((req, res) => agentsController.getAgentExecutions(req, res)));
agentsRouter.get("/:agentId/history", asyncHandler((req, res) => agentsController.getAgentExecutions(req, res)));
agentsRouter.get("/:agentId/activity", asyncHandler((req, res) => agentsController.getAgentActivities(req, res)));
