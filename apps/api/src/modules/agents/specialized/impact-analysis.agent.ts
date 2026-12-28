import type { ImpactAnalysis } from "@repomate/shared";
import { impactService } from "../../bug-investigation/impact/impact.service";

export class ImpactAnalysisAgent {
  public readonly agentId = "impact-analysis-agent";

  public async execute(input: { investigationId: string }): Promise<ImpactAnalysis> {
    return impactService.getByInvestigationId(input.investigationId);
  }
}

export const impactAnalysisAgent = new ImpactAnalysisAgent();
