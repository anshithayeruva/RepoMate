import { Router } from "express";
import { asyncHandler } from "../../../utils/async-handler";
import { changesController } from "../code-changes/changes.controller";
import { fixController } from "./fix.controller";

export const fixRouter = Router();

// Frontend-aligned routes
fixRouter.get("/fixes", asyncHandler((req, res) => fixController.listFixes(req, res)));
fixRouter.post("/fixes/generate", asyncHandler((req, res) => fixController.generateFix(req, res)));
fixRouter.get("/fixes/:fixId", asyncHandler((req, res) => fixController.getFixById(req, res)));
fixRouter.post(
  "/fixes/:fixId/approval",
  asyncHandler((req, res) => changesController.submitApproval(req, res))
);

// Section 8 REST contract routes
fixRouter.post(
  "/investigations/:investigationId/generate-fix",
  asyncHandler((req, res) => fixController.generateFix(req, res))
);
fixRouter.get(
  "/investigations/:investigationId/fixes",
  asyncHandler((req, res) => fixController.listFixes(req, res))
);
fixRouter.post(
  "/fixes/:fixId/regenerate",
  asyncHandler((req, res) => fixController.regenerateFix(req, res))
);
fixRouter.get(
  "/fixes/:fixId/diff",
  asyncHandler((req, res) => changesController.getFixDiff(req, res))
);
fixRouter.get(
  "/fixes/:fixId/files",
  asyncHandler((req, res) => changesController.getFixFiles(req, res))
);
fixRouter.get(
  "/fixes/:fixId/files/:fileId",
  asyncHandler((req, res) => changesController.getFixFileById(req, res))
);
fixRouter.post(
  "/fixes/:fixId/approve",
  asyncHandler((req, res) => changesController.approveFix(req, res))
);
fixRouter.post(
  "/fixes/:fixId/reject",
  asyncHandler((req, res) => changesController.rejectFix(req, res))
);
