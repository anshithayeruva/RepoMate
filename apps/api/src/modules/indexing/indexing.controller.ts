import type { Request, Response } from "express";
import { triggerReindexSchema } from "@repomate/shared";
import { indexingService } from "./indexing.service";

export class IndexingController {
  public async getStatus(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const status = await indexingService.getIndexingStatus(repoId);
    res.json(status);
  }

  public async getHistory(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const history = await indexingService.getIndexingHistory(repoId);
    res.json(history);
  }

  public async triggerReindex(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const body = triggerReindexSchema.parse(req.body ?? {});
    const headerToken = req.header("X-GitHub-Token");
    const result = await indexingService.triggerReindex(repoId, {
      branch: body.branch,
      trigger: body.trigger,
      accessToken: headerToken,
    });
    res.status(202).json(result);
  }
}

export const indexingController = new IndexingController();
