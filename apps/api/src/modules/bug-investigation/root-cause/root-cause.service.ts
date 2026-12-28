import { prisma } from "@repomate/database";
import type { RootCauseReport } from "@repomate/shared";
import { NotFoundError } from "../../../utils/errors";
import { mapDbRootCauseToDto } from "../utils/investigation-mapper";

export class RootCauseService {
  public async getByInvestigationId(investigationId: string): Promise<RootCauseReport> {
    const row = await prisma.rootCauseReport.findUnique({
      where: { investigationId },
    });

    if (!row) {
      throw new NotFoundError(`Root cause report for investigation "${investigationId}" not found`);
    }

    return mapDbRootCauseToDto(row);
  }

  public async getLatestByIssueId(issueId: string): Promise<RootCauseReport> {
    const row = await prisma.rootCauseReport.findFirst({
      where: { issueId },
      orderBy: { generatedAt: "desc" },
    });

    if (!row) {
      throw new NotFoundError(`Root cause report for issue "${issueId}" not found`);
    }

    return mapDbRootCauseToDto(row);
  }
}

export const rootCauseService = new RootCauseService();
