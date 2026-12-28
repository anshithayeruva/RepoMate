import { MOCK_DEPENDENCY_GRAPH } from "@/lib/mock-data";
import { isMockMode, simulateLatency } from "./api";
import type { DependencyGraph } from "@/types";

/**
 * Dependency Graph Service
 * Backend endpoints are intentionally not hardcoded here until agreed with the backend developer.
 */

export async function getDependencyGraph(repoId: string): Promise<DependencyGraph> {
  if (isMockMode()) {
    return simulateLatency(
      {
        ...MOCK_DEPENDENCY_GRAPH,
        repoId,
      },
      190
    );
  }
  throw new Error("Dependency graph endpoint not configured yet.");
}
