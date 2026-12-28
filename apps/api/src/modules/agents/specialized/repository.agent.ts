import { structureService } from "../../code-structure/structure.service";
import { repositoryService } from "../../repositories/repository.service";
import type { RepositoryContextPayload } from "../orchestrator/orchestrator.types";

export class RepositoryAgent {
  public readonly agentId = "repository-agent";

  public async execute(input: { repositoryId: string }): Promise<RepositoryContextPayload> {
    const [repository, structure] = await Promise.all([
      repositoryService.getRepositoryById(input.repositoryId),
      structureService.getStructureAnalysis(input.repositoryId),
    ]);

    return {
      repository,
      structure,
      fileCount: repository.totalFiles,
    };
  }
}

export const repositoryAgent = new RepositoryAgent();
