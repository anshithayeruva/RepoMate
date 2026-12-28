import { Router } from "express";
import { prisma } from "@repomate/database";
import { githubRouter } from "../modules/github/github.routes";
import { repositoryRouter } from "../modules/repositories/repository.routes";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res) => {
  let database = "disconnected";
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "connected";
  } catch {
    database = "disconnected";
  }

  res.json({
    status: "ok",
    service: "repomate-api",
    module: "Module 1 - Repositories",
    database,
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use("/github", githubRouter);
apiRouter.use("/repositories", repositoryRouter);
