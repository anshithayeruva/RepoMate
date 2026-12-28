import { apiRequest } from "./api";
import type { ProposedFix } from "@/types";

export async function listProposedFixes(issueId?: string): Promise<ProposedFix[]> {
  return apiRequest<ProposedFix[]>("/fixes-testing/fixes", {
    query: { issueId },
  });
}

export async function generateFix(
  issueId: string,
  repositoryId: string
): Promise<ProposedFix> {
  return apiRequest<ProposedFix>("/fixes-testing/fixes/generate", {
    method: "POST",
    body: { issueId, repositoryId },
  });
}
