import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { dashboardController } from "./dashboard.controller";

export const dashboardRouter = Router();

dashboardRouter.get("/overview", asyncHandler((req, res) => dashboardController.getOverview(req, res)));
dashboardRouter.get("/stats", asyncHandler((req, res) => dashboardController.getStats(req, res)));
