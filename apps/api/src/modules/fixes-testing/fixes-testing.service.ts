import { buildFixesTestingGraph } from "./orchestrator/fixes-testing.graph";

export class FixesTestingService {
  public async runWorkflow(investigationId: string) {
    const graph = buildFixesTestingGraph();
    return graph.invoke({
      investigationId,
      repositoryId: "",
      issueId: "",
      currentStage: "investigation_retrieval",
      progress: 0,
      proposedFix: null,
      generatedTests: [],
      execution: null,
      awaitingHumanApproval: false,
      errorMessage: null,
    });
  }
}

export const fixesTestingService = new FixesTestingService();
