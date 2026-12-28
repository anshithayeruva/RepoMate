import { bugInvestigationService } from "../../bug-investigation/bug-investigation.service";
import { issueService } from "../../bug-investigation/issues/issue.service";
import type { IssueContextPayload } from "../orchestrator/orchestrator.types";

export class BugInvestigationAgent {
  public readonly agentId = "bug-investigation-agent";

  public async execute(input: {
    issueId: string;
    investigationId: string;
  }): Promise<IssueContextPayload> {
    const [issue, investigation] = await Promise.all([
      issueService.getIssueById(input.issueId),
      bugInvestigationService.getInvestigationById(input.investigationId),
    ]);

    return {
      issue,
      investigationId: investigation.id,
      analysisReport: investigation.report,
    };
  }
}

export const bugInvestigationAgent = new BugInvestigationAgent();
