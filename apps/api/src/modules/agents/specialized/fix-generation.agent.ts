import type { ProposedFix } from "@repomate/shared";
import { fixService } from "../../fixes-testing/fix-generation/fix.service";

export class FixGenerationAgent {
  public readonly agentId = "fix-generation-agent";

  public async execute(input: { investigationId: string }): Promise<ProposedFix> {
    const existing = await fixService.listFixes({ investigationId: input.investigationId });
    if (existing.length > 0) {
      return existing[0];
    }
    return fixService.generateFixForInvestigation(input.investigationId);
  }
}

export const fixGenerationAgent = new FixGenerationAgent();
