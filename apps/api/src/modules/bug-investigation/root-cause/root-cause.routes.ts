import { Router } from "express";
import { asyncHandler } from "../../../utils/async-handler";
import { rootCauseController } from "./root-cause.controller";

export const rootCauseRouter = Router();

rootCauseRouter.get(
  "/root-cause/:issueId",
  asyncHandler((req, res) => rootCauseController.getLatestByIssueId(req, res))
);
rootCauseRouter.get(
  "/investigations/:investigationId/root-cause",
  asyncHandler((req, res) => rootCauseController.getByInvestigationId(req, res))
);
