import { ApiClientError, apiRequest } from "./api";
import type { FixApproval, ProposedFix } from "@/types";

export async function getFixById(fixId: string): Promise<ProposedFix | null> {
  try {
    return await apiRequest<ProposedFix>(`/fixes-testing/fixes/${encodeURIComponent(fixId)}`);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function submitFixApproval(
  fixId: string,
  decision: "approved" | "rejected",
  comment?: string
): Promise<FixApproval> {
  return apiRequest<FixApproval>(
    `/fixes-testing/fixes/${encodeURIComponent(fixId)}/approval`,
    {
      method: "POST",
      body: { decision, comment },
    }
  );
}
