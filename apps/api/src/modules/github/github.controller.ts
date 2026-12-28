import type { Request, Response } from "express";
import { githubMetadataQuerySchema } from "@repomate/shared";
import { githubService } from "./github.service";

export class GitHubController {
  public async getStatus(_req: Request, res: Response): Promise<void> {
    res.json({
      configured: githubService.isAuthConfigured(),
      provider: "github",
    });
  }

  public async getMetadata(req: Request, res: Response): Promise<void> {
    const { url, branch } = githubMetadataQuerySchema.parse(req.query);
    const headerToken = req.header("X-GitHub-Token");
    const metadata = await githubService.getRepositoryMetadata(url, branch, headerToken);
    res.json(metadata);
  }
}

export const githubController = new GitHubController();
