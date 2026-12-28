import type { Request, Response } from "express";
import { listIssuesQuerySchema, syncIssuesBodySchema } from "@repomate/shared";
import { issueService } from "./issue.service";

export class IssueController {
  public async listIssues(req: Request, res: Response): Promise<void> {
    const query = listIssuesQuerySchema.parse(req.query);
    const repositoryId = req.params.repositoryId
      ? String(req.params.repositoryId)
      : query.repositoryId;

    const issues = await issueService.listIssues({
      ...query,
      repositoryId,
    });
    res.json(issues);
  }

  public async getIssueById(req: Request, res: Response): Promise<void> {
    const issueId = String(req.params.issueId);
    const issue = await issueService.getIssueById(issueId);
    res.json(issue);
  }

  public async getIssueByNumber(req: Request, res: Response): Promise<void> {
    const repositoryId = String(req.params.repositoryId);
    const issueNumber = Number(req.params.issueNumber);
    const headerToken = req.header("X-GitHub-Token");
    const issue = await issueService.getIssueByNumber(repositoryId, issueNumber, headerToken);
    res.json(issue);
  }

  public async getIssueComments(req: Request, res: Response): Promise<void> {
    const repositoryId = String(req.params.repositoryId);
    const issueNumber = Number(req.params.issueNumber);
    const headerToken = req.header("X-GitHub-Token");
    const comments = await issueService.getIssueComments(repositoryId, issueNumber, headerToken);
    res.json(comments);
  }

  public async syncIssues(req: Request, res: Response): Promise<void> {
    const headerToken = req.header("X-GitHub-Token");
    if (req.params.repositoryId) {
      const repositoryId = String(req.params.repositoryId);
      const state = (req.body?.state as "open" | "closed" | "all" | undefined) ?? "all";
      const issues = await issueService.syncRepositoryIssues(repositoryId, {
        state,
        accessToken: headerToken,
      });
      res.json(issues);
      return;
    }

    const body = syncIssuesBodySchema.parse(req.body);
    const issues = await issueService.syncRepositoryIssues(body.repositoryId, {
      state: body.state,
      accessToken: headerToken,
    });
    res.json(issues);
  }
}

export const issueController = new IssueController();
