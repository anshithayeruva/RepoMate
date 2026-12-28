import type { Request, Response } from "express";
import { rootCauseService } from "./root-cause.service";

export class RootCauseController {
  public async getByInvestigationId(req: Request, res: Response): Promise<void> {
    const investigationId = String(req.params.investigationId);
    const report = await rootCauseService.getByInvestigationId(investigationId);
    res.json(report);
  }

  public async getLatestByIssueId(req: Request, res: Response): Promise<void> {
    const issueId = String(req.params.issueId);
    const report = await rootCauseService.getLatestByIssueId(issueId);
    res.json(report);
  }
}

export const rootCauseController = new RootCauseController();
