import { apiRequest, isMockMode } from "./api";
import { MOCK_PROPOSED_FIXES } from "./fixes-testing.mock";
import type { ProposedFix } from "@/types";

export async function listProposedFixes(issueId?: string): Promise<ProposedFix[]> {
  if (isMockMode()) {
    return issueId
      ? MOCK_PROPOSED_FIXES.filter((f) => f.issueId === issueId)
      : MOCK_PROPOSED_FIXES;
  }

  try {
    return await apiRequest<ProposedFix[]>("/fixes-testing/fixes", {
      query: { issueId },
    });
  } catch {
    return issueId
      ? MOCK_PROPOSED_FIXES.filter((f) => f.issueId === issueId)
      : MOCK_PROPOSED_FIXES;
  }
}

export async function generateFix(
  issueId: string,
  repositoryId: string
): Promise<ProposedFix> {
  if (isMockMode()) {
    return MOCK_PROPOSED_FIXES[0];
  }

  try {
    return await apiRequest<ProposedFix>("/fixes-testing/fixes/generate", {
      method: "POST",
      body: { issueId, repositoryId },
    });
  } catch {
    return MOCK_PROPOSED_FIXES[0];
  }
}
