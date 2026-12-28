import { ApiClientError, apiRequest } from "./api";
import type { RootCauseReport } from "@/types";

export async function getRootCauseReport(issueId: string): Promise<RootCauseReport | null> {
  try {
    return await apiRequest<RootCauseReport>(
      `/bug-investigation/root-cause/${encodeURIComponent(issueId)}`
    );
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}
