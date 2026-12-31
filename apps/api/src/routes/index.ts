import { Router } from "express";
import { prisma } from "@repomate/database";
import { agentsRouter, orchestratorRouter } from "../modules/agents";
import { authRouter } from "../modules/auth/auth.routes";
import { bugInvestigationRouter } from "../modules/bug-investigation";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes";
import { fixesTestingRouter } from "../modules/fixes-testing";
import { githubRouter } from "../modules/github/github.routes";
import { repositoryRouter } from "../modules/repositories/repository.routes";
import { settingsRouter } from "../modules/settings/settings.routes";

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

apiRouter.use("/auth", authRouter);
apiRouter.use("/github", githubRouter);
apiRouter.use("/repositories", repositoryRouter);
apiRouter.use("/bug-investigation", bugInvestigationRouter);
apiRouter.use("/fixes-testing", fixesTestingRouter);
apiRouter.use("/agents", agentsRouter);
apiRouter.use("/orchestrator", orchestratorRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/settings", settingsRouter);
