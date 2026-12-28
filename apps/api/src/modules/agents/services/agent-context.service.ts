import { prisma } from "@repomate/database";
import { NotFoundError } from "../../../utils/errors";

export class AgentContextService {
  public async validateWorkflowContext(params: {
    repositoryId: string;
    investigationId: string;
    issueId?: string;
  }) {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: params.repositoryId }, { slug: params.repositoryId }] },
    });
    if (!repo) {
      throw new NotFoundError(`Repository "${params.repositoryId}" not found`);
    }

    const investigation = await prisma.bugInvestigation.findUnique({
      where: { id: params.investigationId },
      include: { issue: true },
    });
    if (!investigation || investigation.repositoryId !== repo.id) {
      throw new NotFoundError(
        `Investigation "${params.investigationId}" not found for repository "${repo.fullName}"`
      );
    }

    return {
      repository: repo,
      investigation,
      issue: investigation.issue,
    };
  }
}

export const agentContextService = new AgentContextService();
