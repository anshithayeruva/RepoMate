import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { settingsController } from "./settings.controller";

export const settingsRouter = Router();

settingsRouter.get("/", asyncHandler((req, res) => settingsController.getSettings(req, res)));
settingsRouter.patch("/", asyncHandler((req, res) => settingsController.updateSettings(req, res)));
settingsRouter.post(
  "/test-connections",
  asyncHandler((req, res) => settingsController.testConnections(req, res))
);
