import type { Request, Response } from "express";
import { dependencyService } from "./dependency.service";

export class DependencyController {
  public async getDependencyGraph(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const graph = await dependencyService.getDependencyGraph(repoId);
    res.json(graph);
  }

  public async lookupFileDependencies(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const filePath = String(req.query.path ?? "");
    const result = await dependencyService.lookupFileDependencies(repoId, filePath);
    res.json(result);
  }
}

export const dependencyController = new DependencyController();
