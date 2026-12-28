import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { dependencyController } from "./dependency.controller";

export const dependencyRouter = Router({ mergeParams: true });

dependencyRouter.get("/", asyncHandler((req, res) => dependencyController.getDependencyGraph(req, res)));
dependencyRouter.get("/lookup", asyncHandler((req, res) => dependencyController.lookupFileDependencies(req, res)));
