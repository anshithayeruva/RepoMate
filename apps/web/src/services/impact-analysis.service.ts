import { ApiClientError, apiRequest } from "./api";
import type { ImpactAnalysis } from "@/types";

export async function getImpactAnalysis(issueId: string): Promise<ImpactAnalysis | null> {
  try {
    return await apiRequest<ImpactAnalysis>(
      `/bug-investigation/affected-modules/${encodeURIComponent(issueId)}`
    );
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}
