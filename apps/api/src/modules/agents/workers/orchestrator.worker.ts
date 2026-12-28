import { orchestratorService } from "../orchestrator/orchestrator.service";

export class OrchestratorWorker {
  public async enqueueWorkflow(params: {
    repositoryId: string;
    investigationId: string;
    issueId?: string;
  }) {
    return orchestratorService.startWorkflow(params);
  }
}

export const orchestratorWorker = new OrchestratorWorker();
