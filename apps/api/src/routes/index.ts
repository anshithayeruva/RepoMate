import { Router } from "express";
import { prisma } from "@repomate/database";
import { agentsRouter, orchestratorRouter } from "../modules/agents";
import { bugInvestigationRouter } from "../modules/bug-investigation";
import { fixesTestingRouter } from "../modules/fixes-testing";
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
    module: "RepoMate API (Modules 1-4)",
    database,
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use("/github", githubRouter);
apiRouter.use("/repositories", repositoryRouter);
apiRouter.use("/bug-investigation", bugInvestigationRouter);
apiRouter.use("/fixes-testing", fixesTestingRouter);
apiRouter.use("/agents", agentsRouter);
apiRouter.use("/orchestrator", orchestratorRouter);
