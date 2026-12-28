import { apiRequest, isMockMode } from "./api";
import { MOCK_IMPACT_ANALYSES } from "./bug-investigation.mock";
import type { ImpactAnalysis } from "@/types";

export async function getImpactAnalysis(issueId: string): Promise<ImpactAnalysis | null> {
  if (isMockMode()) {
    return MOCK_IMPACT_ANALYSES[issueId] ?? MOCK_IMPACT_ANALYSES["issue-104"] ?? null;
  }

  try {
    return await apiRequest<ImpactAnalysis>(
      `/bug-investigation/affected-modules/${encodeURIComponent(issueId)}`
    );
  } catch {
    return MOCK_IMPACT_ANALYSES[issueId] ?? MOCK_IMPACT_ANALYSES["issue-104"] ?? null;
  }
}
