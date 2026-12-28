import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { githubController } from "./github.controller";

export const githubRouter = Router();

githubRouter.get("/status", asyncHandler((req, res) => githubController.getStatus(req, res)));
githubRouter.get("/metadata", asyncHandler((req, res) => githubController.getMetadata(req, res)));
