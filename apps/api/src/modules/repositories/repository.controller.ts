import type { Request, Response } from "express";
import { connectRepositorySchema } from "@repomate/shared";
import { repositoryService } from "./repository.service";

export class RepositoryController {
  public async list(_req: Request, res: Response): Promise<void> {
    const repositories = await repositoryService.listRepositories();
    res.json(repositories);
  }

  public async getById(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const repository = await repositoryService.getRepositoryById(repoId);
    res.json(repository);
  }

  public async connect(req: Request, res: Response): Promise<void> {
    const input = connectRepositorySchema.parse(req.body);
    const headerToken = req.header("X-GitHub-Token");
    const repository = await repositoryService.connectRepository({
      ...input,
      accessToken: input.accessToken ?? headerToken,
    });
    res.status(201).json(repository);
  }

  public async remove(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    await repositoryService.deleteRepository(repoId);
    res.status(204).send();
  }

  public async getFiles(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const tree = await repositoryService.getRepositoryFiles(repoId);
    res.json(tree);
  }

  public async getFileContent(req: Request, res: Response): Promise<void> {
    const repoId = String(req.params.repoId);
    const filePath = String(req.query.path ?? "");
    const content = await repositoryService.getFileContent(repoId, filePath);
    res.json(content);
  }
}

export const repositoryController = new RepositoryController();
