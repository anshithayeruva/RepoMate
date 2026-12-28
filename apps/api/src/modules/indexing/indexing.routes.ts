import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { indexingController } from "./indexing.controller";

export const indexingRouter = Router({ mergeParams: true });

indexingRouter.get("/status", asyncHandler((req, res) => indexingController.getStatus(req, res)));
indexingRouter.get("/history", asyncHandler((req, res) => indexingController.getHistory(req, res)));
indexingRouter.post("/reindex", asyncHandler((req, res) => indexingController.triggerReindex(req, res)));
