import { START, StateGraph } from "@langchain/langgraph";
import { routeAfterStage } from "./orchestrator.conditions";
import { createOrchestratorNodes, type OrchestratorNodeHooks } from "./orchestrator.nodes";
import { OrchestratorGraphAnnotation } from "./orchestrator.state";

export function buildOrchestratorGraph(hooks: OrchestratorNodeHooks) {
  const nodes = createOrchestratorNodes(hooks);

  const graph = new StateGraph(OrchestratorGraphAnnotation)
    .addNode("repository_context", nodes.repositoryContextNode)
    .addNode("issue_understanding", nodes.issueUnderstandingNode)
    .addNode("code_analysis", nodes.codeAnalysisNode)
    .addNode("root_cause", nodes.rootCauseNode)
    .addNode("impact_analysis", nodes.impactAnalysisNode)
    .addNode("fix_generation", nodes.fixGenerationNode)
    .addNode("test_generation", nodes.testGenerationNode)
    .addNode("test_execution", nodes.testExecutionNode)
    .addNode("final_verification", nodes.finalVerificationNode)
    .addEdge(START, "repository_context")
    .addConditionalEdges("repository_context", routeAfterStage("issue_understanding"))
    .addConditionalEdges("issue_understanding", routeAfterStage("code_analysis"))
    .addConditionalEdges("code_analysis", routeAfterStage("root_cause"))
    .addConditionalEdges("root_cause", routeAfterStage("impact_analysis"))
    .addConditionalEdges("impact_analysis", routeAfterStage("fix_generation"))
    .addConditionalEdges("fix_generation", routeAfterStage("test_generation"))
    .addConditionalEdges("test_generation", routeAfterStage("test_execution"))
    .addConditionalEdges("test_execution", routeAfterStage("final_verification"));

  return graph.compile();
}
