import { MOCK_STRUCTURE_ANALYSIS } from "@/lib/mock-data";
import { isMockMode, simulateLatency } from "./api";
import type { StructureAnalysis } from "@/types";

/**
 * Code Structure Analysis Service
 * Backend endpoints are intentionally not hardcoded here until agreed with the backend developer.
 */

export async function getStructureAnalysis(repoId: string): Promise<StructureAnalysis> {
  if (isMockMode()) {
    return simulateLatency(
      {
        ...MOCK_STRUCTURE_ANALYSIS,
        repoId,
      },
      180
    );
  }
  throw new Error("Structure analysis endpoint not configured yet.");
}
