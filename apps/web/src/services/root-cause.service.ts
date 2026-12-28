import { apiRequest, isMockMode } from "./api";
import { MOCK_ROOT_CAUSES } from "./bug-investigation.mock";
import type { RootCauseReport } from "@/types";

export async function getRootCauseReport(issueId: string): Promise<RootCauseReport | null> {
  if (isMockMode()) {
    return MOCK_ROOT_CAUSES[issueId] ?? MOCK_ROOT_CAUSES["issue-104"] ?? null;
  }

  try {
    return await apiRequest<RootCauseReport>(
      `/bug-investigation/root-cause/${encodeURIComponent(issueId)}`
    );
  } catch {
    return MOCK_ROOT_CAUSES[issueId] ?? MOCK_ROOT_CAUSES["issue-104"] ?? null;
  }
}
