import type { Request, Response } from "express";
import { fixesTestingService } from "./fixes-testing.service";

export class FixesTestingController {
  public async runWorkflow(req: Request, res: Response): Promise<void> {
    const investigationId = String(req.params.investigationId);
    const result = await fixesTestingService.runWorkflow(investigationId);
    res.status(201).json(result);
  }
}

export const fixesTestingController = new FixesTestingController();
