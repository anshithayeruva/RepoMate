import { apiRequest } from "./api";
import type { SemanticSearchFilters, SemanticSearchResponse } from "@/types";

export async function getSuggestedQueries(repoId: string): Promise<string[]> {
  return apiRequest<string[]>(`/repositories/${encodeURIComponent(repoId)}/search/suggestions`);
}

export async function semanticCodeSearch(
  repoId: string,
  query: string,
  filters: SemanticSearchFilters = {}
): Promise<SemanticSearchResponse> {
  return apiRequest<SemanticSearchResponse>(
    `/repositories/${encodeURIComponent(repoId)}/search`,
    {
      method: "POST",
      body: { query, filters },
    }
  );
}
