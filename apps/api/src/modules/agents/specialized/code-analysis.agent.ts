import { dependencyService } from "../../dependencies/dependency.service";
import { searchService } from "../../semantic-search/search.service";
import type { CodeAnalysisPayload } from "../orchestrator/orchestrator.types";

export class CodeAnalysisAgent {
  public readonly agentId = "code-analysis-agent";

  public async execute(input: {
    repositoryId: string;
    query: string;
  }): Promise<CodeAnalysisPayload> {
    const [searchRes, graph] = await Promise.all([
      searchService.semanticCodeSearch(input.repositoryId, input.query || "bug error handler", {
        limit: 10,
      }),
      dependencyService.getDependencyGraph(input.repositoryId),
    ]);

    const relevantFiles = Array.from(new Set(searchRes.results.map((r) => r.filePath)));

    return {
      relevantFiles,
      symbolsCount: searchRes.results.length,
      dependencyCount: graph.totalEdges,
    };
  }
}

export const codeAnalysisAgent = new CodeAnalysisAgent();
