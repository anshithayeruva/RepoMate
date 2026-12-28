import type { Request, Response } from "express";
import { impactService } from "./impact.service";

export class ImpactController {
  public async getByInvestigationId(req: Request, res: Response): Promise<void> {
    const investigationId = String(req.params.investigationId);
    const impact = await impactService.getByInvestigationId(investigationId);
    res.json(impact);
  }

  public async getLatestByIssueId(req: Request, res: Response): Promise<void> {
    const issueId = String(req.params.issueId);
    const impact = await impactService.getLatestByIssueId(issueId);
    res.json(impact);
  }
}

export const impactController = new ImpactController();
