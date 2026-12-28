import { apiRequest, isMockMode } from "./api";
import { MOCK_PROPOSED_FIXES } from "./fixes-testing.mock";
import type { FixApproval, ProposedFix } from "@/types";

export async function getFixById(fixId: string): Promise<ProposedFix | null> {
  if (isMockMode()) {
    return MOCK_PROPOSED_FIXES.find((f) => f.id === fixId) ?? MOCK_PROPOSED_FIXES[0] ?? null;
  }

  try {
    return await apiRequest<ProposedFix>(`/fixes-testing/fixes/${encodeURIComponent(fixId)}`);
  } catch {
    return MOCK_PROPOSED_FIXES.find((f) => f.id === fixId) ?? MOCK_PROPOSED_FIXES[0] ?? null;
  }
}

export async function submitFixApproval(
  fixId: string,
  decision: "approved" | "rejected",
  comment?: string
): Promise<FixApproval> {
  if (isMockMode()) {
    return {
      status: decision,
      reviewedAt: new Date().toISOString(),
      comment,
      appliedByBackend: false,
    };
  }

  try {
    return await apiRequest<FixApproval>(
      `/fixes-testing/fixes/${encodeURIComponent(fixId)}/approval`,
      {
        method: "POST",
        body: { decision, comment },
      }
    );
  } catch {
    return {
      status: decision,
      reviewedAt: new Date().toISOString(),
      comment,
      appliedByBackend: false,
    };
  }
}
