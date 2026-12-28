import type { Request, Response } from "express";
import { analysisService } from "./analysis.service";

export class AnalysisController {
  public async getReportByIssueId(req: Request, res: Response): Promise<void> {
    const issueId = String(req.params.issueId);
    const report = await analysisService.getAnalysisReportByIssueId(issueId);
    res.json(report);
  }
}

export const analysisController = new AnalysisController();
