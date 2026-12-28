import type { Request, Response } from "express";
import { structureService } from "./structure.service";

export class StructureController {
  public async getStructureAnalysis(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const analysis = await structureService.getStructureAnalysis(repoId);
    res.json(analysis);
  }
}

export const structureController = new StructureController();
