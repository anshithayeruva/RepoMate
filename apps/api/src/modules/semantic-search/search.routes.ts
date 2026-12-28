import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { searchController } from "./search.controller";

export const searchRouter = Router({ mergeParams: true });

searchRouter.get("/suggestions", asyncHandler((req, res) => searchController.getSuggestedQueries(req, res)));
searchRouter.post("/", asyncHandler((req, res) => searchController.semanticSearch(req, res)));
