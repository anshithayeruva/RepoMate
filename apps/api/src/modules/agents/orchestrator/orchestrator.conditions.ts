import { END } from "@langchain/langgraph";
import type { OrchestratorGraphState } from "./orchestrator.state";

export function routeAfterStage(nextStage: string) {
  return (state: OrchestratorGraphState): string => {
    if (
      state.executionStatus === "failed" ||
      state.executionStatus === "cancelled" ||
      state.executionStatus === "waiting" ||
      state.failedStages.length > 0
    ) {
      return END;
    }
    return nextStage;
  };
}
