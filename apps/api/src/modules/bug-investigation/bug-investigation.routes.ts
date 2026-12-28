import { Router } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler } from "../../utils/async-handler";
import { bugInvestigationController } from "./bug-investigation.controller";
import { impactRouter } from "./impact/impact.routes";
import { issueRouter } from "./issues/issue.routes";
import { rootCauseRouter } from "./root-cause/root-cause.routes";

export const bugInvestigationRouter = Router();

const investigationRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many bug investigation requests. Please wait a minute before retrying.",
    },
  },
});

bugInvestigationRouter.use(issueRouter);
bugInvestigationRouter.use(rootCauseRouter);
bugInvestigationRouter.use(impactRouter);

// Frontend-aligned analysis routes
bugInvestigationRouter.post(
  "/analysis/start",
  investigationRateLimiter,
  asyncHandler((req, res) => bugInvestigationController.startInvestigation(req, res))
);
bugInvestigationRouter.get(
  "/analysis/:issueId",
  asyncHandler((req, res) => bugInvestigationController.getInvestigation(req, res))
);
bugInvestigationRouter.get(
  "/analysis/:issueId/stream",
  asyncHandler((req, res) => bugInvestigationController.streamProgress(req, res))
);

// Section 7 REST contract routes
bugInvestigationRouter.post(
  "/issues/:issueId/investigate",
  investigationRateLimiter,
  asyncHandler((req, res) => bugInvestigationController.startInvestigation(req, res))
);
bugInvestigationRouter.get(
  "/investigations/:investigationId",
  asyncHandler((req, res) => bugInvestigationController.getInvestigation(req, res))
);
bugInvestigationRouter.get(
  "/investigations/:investigationId/progress",
  asyncHandler((req, res) => bugInvestigationController.getProgress(req, res))
);
bugInvestigationRouter.get(
  "/investigations/:investigationId/stream",
  asyncHandler((req, res) => bugInvestigationController.streamProgress(req, res))
);
