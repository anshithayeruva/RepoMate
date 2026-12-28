import { Router } from "express";
import { asyncHandler } from "../../../utils/async-handler";
import { impactController } from "./impact.controller";

export const impactRouter = Router();

impactRouter.get(
  "/affected-modules/:issueId",
  asyncHandler((req, res) => impactController.getLatestByIssueId(req, res))
);
impactRouter.get(
  "/investigations/:investigationId/affected-modules",
  asyncHandler((req, res) => impactController.getByInvestigationId(req, res))
);
