import type { Request, Response } from "express";
import { fixApprovalBodySchema } from "@repomate/shared";
import { changesService } from "./changes.service";

export class ChangesController {
  public async getFixDiff(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const diff = await changesService.getFixDiff(fixId);
    res.json(diff);
  }

  public async getFixFiles(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const files = await changesService.getFixFiles(fixId);
    res.json(files);
  }

  public async getFixFileById(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const fileId = String(req.params.fileId);
    const file = await changesService.getFixFileById(fixId, fileId);
    res.json(file);
  }

  public async submitApproval(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const body = fixApprovalBodySchema.parse(req.body);
    const approval = await changesService.submitApproval(
      fixId,
      body.decision,
      body.comment,
      body.reviewedBy
    );
    res.json(approval);
  }

  public async approveFix(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const comment = typeof req.body?.comment === "string" ? req.body.comment : undefined;
    const reviewedBy = typeof req.body?.reviewedBy === "string" ? req.body.reviewedBy : "developer";
    const approval = await changesService.submitApproval(fixId, "approved", comment, reviewedBy);
    res.json(approval);
  }

  public async rejectFix(req: Request, res: Response): Promise<void> {
    const fixId = String(req.params.fixId);
    const comment = typeof req.body?.comment === "string" ? req.body.comment : undefined;
    const reviewedBy = typeof req.body?.reviewedBy === "string" ? req.body.reviewedBy : "developer";
    const approval = await changesService.submitApproval(fixId, "rejected", comment, reviewedBy);
    res.json(approval);
  }
}

export const changesController = new ChangesController();
