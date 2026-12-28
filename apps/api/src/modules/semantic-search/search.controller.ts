import type { Request, Response } from "express";
import { semanticSearchSchema } from "@repomate/shared";
import { searchService } from "./search.service";

export class SearchController {
  public async getSuggestedQueries(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const queries = await searchService.getSuggestedQueries(repoId);
    res.json(queries);
  }

  public async semanticSearch(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const { query, filters } = semanticSearchSchema.parse(req.body);
    const response = await searchService.semanticCodeSearch(repoId, query, filters);
    res.json(response);
  }
}

export const searchController = new SearchController();
