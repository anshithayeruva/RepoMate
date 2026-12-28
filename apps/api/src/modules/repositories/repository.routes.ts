import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { structureRouter } from "../code-structure/structure.routes";
import { dependencyRouter } from "../dependencies/dependency.routes";
import { indexingRouter } from "../indexing/indexing.routes";
import { searchRouter } from "../semantic-search/search.routes";
import { repositoryController } from "./repository.controller";

export const repositoryRouter = Router();

repositoryRouter.get("/", asyncHandler((req, res) => repositoryController.list(req, res)));
repositoryRouter.post("/", asyncHandler((req, res) => repositoryController.connect(req, res)));
repositoryRouter.get("/:repoId", asyncHandler((req, res) => repositoryController.getById(req, res)));
repositoryRouter.delete("/:repoId", asyncHandler((req, res) => repositoryController.remove(req, res)));
repositoryRouter.get("/:repoId/files", asyncHandler((req, res) => repositoryController.getFiles(req, res)));
repositoryRouter.get(
  "/:repoId/files/content",
  asyncHandler((req, res) => repositoryController.getFileContent(req, res))
);

repositoryRouter.use("/:repoId/indexing", indexingRouter);
repositoryRouter.use("/:repoId/structure", structureRouter);
repositoryRouter.use("/:repoId/dependencies", dependencyRouter);
repositoryRouter.use("/:repoId/search", searchRouter);
