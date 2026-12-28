import type { Request, Response } from "express";
import { startInvestigationBodySchema } from "@repomate/shared";
import { bugInvestigationService } from "./bug-investigation.service";

export class BugInvestigationController {
  public async startInvestigation(req: Request, res: Response): Promise<void> {
    const issueId = req.params.issueId
      ? String(req.params.issueId)
      : startInvestigationBodySchema.parse(req.body).issueId;
    const repositoryId =
      typeof req.body?.repositoryId === "string" ? req.body.repositoryId : undefined;

    const investigation = await bugInvestigationService.startInvestigation(issueId, repositoryId);
    res.status(202).json(investigation);
  }

  public async getInvestigation(req: Request, res: Response): Promise<void> {
    const id = String(req.params.investigationId ?? req.params.issueId);
    const investigation = await bugInvestigationService.getInvestigationOrLatestByIssue(id);
    res.json(investigation);
  }

  public async getProgress(req: Request, res: Response): Promise<void> {
    const id = String(req.params.investigationId);
    const investigation = await bugInvestigationService.getInvestigationById(id);
    res.json({
      investigationId: investigation.id,
      issueId: investigation.issueId,
      status: investigation.status,
      progress: investigation.progress,
      currentStage: investigation.currentStage,
      stages: investigation.stages,
      timeline: investigation.timeline,
    });
  }

  public async streamProgress(req: Request, res: Response): Promise<void> {
    const key = String(req.params.investigationId ?? req.params.issueId);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendSnapshot = (payload: unknown): void => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const current = await bugInvestigationService.getInvestigationOrLatestByIssue(key);
      sendSnapshot(current);
      if (current.status === "completed" || current.status === "failed") {
        res.end();
        return;
      }
    } catch {
      // Investigation may start momentarily
    }

    const unsubscribe = bugInvestigationService.subscribe(key, (payload) => {
      sendSnapshot(payload);
      if (payload.status === "completed" || payload.status === "failed") {
        unsubscribe();
        res.end();
      }
    });

    req.on("close", () => {
      unsubscribe();
      res.end();
    });
  }
}

export const bugInvestigationController = new BugInvestigationController();
