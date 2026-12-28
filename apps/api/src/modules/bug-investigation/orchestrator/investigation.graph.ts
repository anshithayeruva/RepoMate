import { END, START, StateGraph } from "@langchain/langgraph";
import { createInvestigationNodes, type ProgressCallback } from "./investigation.nodes";
import { InvestigationGraphAnnotation, type InvestigationGraphState } from "./investigation.state";

export function buildInvestigationGraph(onProgress: ProgressCallback) {
  const nodes = createInvestigationNodes(onProgress);

  const continueOrStop = (nextNode: string) => (state: InvestigationGraphState) =>
    state.failedStage ? END : nextNode;

  const graph = new StateGraph(InvestigationGraphAnnotation)
    .addNode("issue_retrieval", nodes.issueRetrievalNode)
    .addNode("issue_understanding", nodes.issueUnderstandingNode)
    .addNode("repo_context_retrieval", nodes.repoContextRetrievalNode)
    .addNode("relevant_code_identification", nodes.relevantCodeIdentificationNode)
    .addNode("bug_analysis", nodes.bugAnalysisNode)
    .addNode("root_cause_detection", nodes.rootCauseDetectionNode)
    .addNode("evidence_validation", nodes.evidenceValidationNode)
    .addNode("affected_module_identification", nodes.affectedModuleIdentificationNode)
    .addNode("report_generation", nodes.reportGenerationNode)
    .addEdge(START, "issue_retrieval")
    .addConditionalEdges("issue_retrieval", continueOrStop("issue_understanding"), [
      "issue_understanding",
      END,
    ])
    .addConditionalEdges("issue_understanding", continueOrStop("repo_context_retrieval"), [
      "repo_context_retrieval",
      END,
    ])
    .addConditionalEdges(
      "repo_context_retrieval",
      continueOrStop("relevant_code_identification"),
      ["relevant_code_identification", END]
    )
    .addConditionalEdges("relevant_code_identification", continueOrStop("bug_analysis"), [
      "bug_analysis",
      END,
    ])
    .addConditionalEdges("bug_analysis", continueOrStop("root_cause_detection"), [
      "root_cause_detection",
      END,
    ])
    .addConditionalEdges("root_cause_detection", continueOrStop("evidence_validation"), [
      "evidence_validation",
      END,
    ])
    .addConditionalEdges(
      "evidence_validation",
      continueOrStop("affected_module_identification"),
      ["affected_module_identification", END]
    )
    .addConditionalEdges("affected_module_identification", continueOrStop("report_generation"), [
      "report_generation",
      END,
    ])
    .addEdge("report_generation", END);

  return graph.compile();
}
