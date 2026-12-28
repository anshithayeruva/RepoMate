import type { RootCauseReport } from "@repomate/shared";
import { rootCauseService } from "../../bug-investigation/root-cause/root-cause.service";

export class RootCauseAgent {
  public readonly agentId = "root-cause-agent";

  public async execute(input: { investigationId: string }): Promise<RootCauseReport> {
    return rootCauseService.getByInvestigationId(input.investigationId);
  }
}

export const rootCauseAgent = new RootCauseAgent();
