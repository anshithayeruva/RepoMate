import { END, START, StateGraph } from "@langchain/langgraph";
import { fixesTestingNodes } from "./fixes-testing.nodes";
import { FixesTestingGraphAnnotation, type FixesTestingGraphState } from "./fixes-testing.state";

export function buildFixesTestingGraph() {
  const graph = new StateGraph(FixesTestingGraphAnnotation)
    .addNode("investigation_retrieval", fixesTestingNodes.investigationRetrievalNode)
    .addNode("fix_generation", fixesTestingNodes.fixGenerationNode)
    .addNode("test_generation", fixesTestingNodes.testGenerationNode)
    .addNode("isolated_test_execution", fixesTestingNodes.isolatedTestExecutionNode)
    .addEdge(START, "investigation_retrieval")
    .addConditionalEdges(
      "investigation_retrieval",
      (state: FixesTestingGraphState) => (state.errorMessage ? END : "fix_generation"),
      ["fix_generation", END]
    )
    .addConditionalEdges(
      "fix_generation",
      (state: FixesTestingGraphState) => (state.errorMessage ? END : "test_generation"),
      ["test_generation", END]
    )
    // Pause at human approval gate unless fix was explicitly approved
    .addConditionalEdges(
      "test_generation",
      (state: FixesTestingGraphState) =>
        state.proposedFix?.approval.status === "approved" ? "isolated_test_execution" : END,
      ["isolated_test_execution", END]
    )
    .addEdge("isolated_test_execution", END);

  return graph.compile();
}
