import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { structureController } from "./structure.controller";

export const structureRouter = Router({ mergeParams: true });

structureRouter.get("/", asyncHandler((req, res) => structureController.getStructureAnalysis(req, res)));
