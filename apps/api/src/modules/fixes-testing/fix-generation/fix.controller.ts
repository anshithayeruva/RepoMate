import type { Request, Response } from "express";
import { generateFixBodySchema } from "@repomate/shared";
import { fixService } from "./fix.service";

export class FixController {
  public async listFixes(req: Request, res: Response): Promise<void> {
    const issueId = typeof req.query.issueId === "string" ? req.query.issueId : undefined;
    const investigationId = req.params.investigationId
      ? String(req.params.investigationId)
      : typeof req.query.investigationId === "string"
        ? req.query.investigationId
        : undefined;

    const fixes = await fixService.listFixes({ issueId, investigationId });
    res.json(fixes);
  }

  public async getFixById(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const fix = await fixService.getFixById(fixId);
    res.json(fix);
  }

  public async generateFix(req: Request, res: Response): Promise<void> {
    if (req.params.investigationId) {
      const investigationId = String(req.params.investigationId);
      const fix = await fixService.generateFixForInvestigation(investigationId);
      res.status(201).json(fix);
      return;
    }

    const body = generateFixBodySchema.parse(req.body);
    if (body.investigationId) {
      const fix = await fixService.generateFixForInvestigation(body.investigationId);
      res.status(201).json(fix);
      return;
    }

    const fix = await fixService.generateFixForIssue(
      body.issueId ?? "",
      body.repositoryId
    );
    res.status(201).json(fix);
  }

  public async regenerateFix(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const fix = await fixService.regenerateFix(fixId);
    res.status(201).json(fix);
  }
}

export const fixController = new FixController();
