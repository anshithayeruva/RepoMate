import { MOCK_SEARCH_CORPUS, MOCK_SUGGESTED_QUERIES } from "@/lib/mock-data";
import { isMockMode, simulateLatency } from "./api";
import type { SemanticSearchFilters, SemanticSearchResponse } from "@/types";

/**
 * Semantic Code Search Service
 * Backend endpoints are intentionally not hardcoded here until agreed with the backend developer.
 */

export async function getSuggestedQueries(_repoId: string): Promise<string[]> {
  if (isMockMode()) {
    return simulateLatency([...MOCK_SUGGESTED_QUERIES], 80);
  }
  throw new Error("Suggested queries endpoint not configured yet.");
}

export async function semanticCodeSearch(
  repoId: string,
  query: string,
  filters: SemanticSearchFilters = {}
): Promise<SemanticSearchResponse> {
  if (isMockMode()) {
    const trimmed = query.trim().toLowerCase();
    const tokens = trimmed
      .split(/[^a-z0-9_]+/)
      .filter((t) => t.length >= 2);

    const scored = MOCK_SEARCH_CORPUS.map((item) => {
      if (!trimmed) return item;
      const haystack = `${item.symbolName} ${item.filePath} ${item.summary} ${item.snippet} ${item.matchedTerms.join(" ")}`.toLowerCase();
      let hits = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) hits += 1;
      }
      const boost = tokens.length > 0 ? (hits / tokens.length) * 0.25 : 0;
      const adjustedScore = Math.min(0.99, Math.max(0.45, item.score * 0.78 + boost));
      return {
        ...item,
        repoId,
        score: Number(adjustedScore.toFixed(2)),
      };
    })
      .filter((item) => {
        if (filters.languages && filters.languages.length > 0 && !filters.languages.includes(item.language)) {
          return false;
        }
        if (filters.directories && filters.directories.length > 0 && !filters.directories.includes(item.directory)) {
          return false;
        }
        if (filters.symbolKinds && filters.symbolKinds.length > 0 && !filters.symbolKinds.includes(item.symbolKind)) {
          return false;
        }
        if (filters.minScore !== undefined && item.score < filters.minScore) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);

    return simulateLatency(
      {
        query,
        repoId,
        latencyMs: 142,
        totalMatches: scored.length,
        results: scored,
      },
      200
    );
  }
  throw new Error("Semantic code search endpoint not configured yet.");
}
