import { prisma } from "@repomate/database";
import type { SemanticSearchResult } from "@repomate/shared";
import { structureService } from "../../code-structure/structure.service";
import { searchService } from "../../semantic-search/search.service";
import type { IndexedFileSnapshot } from "../utils/evidence-validator";
import type { ParsedIssueSignals, RetrievedBugContext } from "./analysis.types";

export class ContextRetrievalService {
  public extractIssueSignals(params: {
    title: string;
    description: string;
    errorLogs?: string;
    comments: Array<{ body: string }>;
  }): ParsedIssueSignals {
    const combined = [
      params.title,
      params.description,
      params.errorLogs ?? "",
      ...params.comments.map((c) => c.body),
    ].join("\n");

    const fileMatches = Array.from(
      new Set(combined.match(/[a-zA-Z0-9_./-]+\.(?:ts|tsx|js|jsx|py|go|rs|java|sql|prisma)/g) ?? [])
    ).slice(0, 15);

    const symbolMatches = Array.from(
      new Set(combined.match(/\b[a-zA-Z_][a-zA-Z0-9_]{2,}(?=\s*\()/g) ?? [])
    ).slice(0, 15);

    const stopWords = new Set([
      "the", "and", "for", "with", "that", "this", "from", "when", "after", "before", "error", "issue",
    ]);
    const keywords = Array.from(
      new Set(
        combined
          .toLowerCase()
          .split(/[^a-z0-9_]+/)
          .filter((t) => t.length >= 3 && !stopWords.has(t))
      )
    ).slice(0, 20);

    const symptoms = combined
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 12 && l.length <= 220 && /(fail|error|crash|bug|cannot|unable|missing|null|undefined|500|404|timeout|broken)/i.test(l))
      .slice(0, 6);

    if (symptoms.length === 0 && params.title.trim()) {
      symptoms.push(params.title.trim());
    }

    return {
      keywords,
      mentionedFiles: fileMatches,
      mentionedSymbols: symbolMatches,
      symptoms,
    };
  }

  public async retrieveRepositoryContext(params: {
    repositoryId: string;
    title: string;
    description: string;
    errorLogs?: string;
    comments: Array<{ body: string }>;
  }): Promise<RetrievedBugContext> {
    const signals = this.extractIssueSignals({
      title: params.title,
      description: params.description,
      errorLogs: params.errorLogs,
      comments: params.comments,
    });

    const searchQuery = [
      params.title,
      ...signals.mentionedFiles,
      ...signals.mentionedSymbols,
      ...signals.keywords.slice(0, 8),
    ]
      .filter(Boolean)
      .join(" ")
      .slice(0, 400);

    let semanticMatches: SemanticSearchResult[] = [];
    try {
      const searchRes = await searchService.semanticCodeSearch(params.repositoryId, searchQuery, {
        limit: 12,
        minScore: 0,
      });
      semanticMatches = searchRes.results;
    } catch {
      semanticMatches = [];
    }

    // Supplement with direct file/symbol matches from indexed files if semantic search returned few results
    const candidatePaths = new Set<string>(semanticMatches.map((m) => m.filePath));
    for (const mf of signals.mentionedFiles) {
      candidatePaths.add(mf.replace(/\\/g, "/").replace(/^\/+/, ""));
    }

    const dbFiles = await prisma.indexedFile.findMany({
      where: {
        repositoryId: params.repositoryId,
        ...(candidatePaths.size > 0
          ? {
              OR: [
                { path: { in: Array.from(candidatePaths) } },
                ...signals.keywords.slice(0, 4).map((kw) => ({
                  path: { contains: kw, mode: "insensitive" as const },
                })),
              ],
            }
          : {}),
      },
      take: 25,
      select: { path: true, language: true, lines: true, content: true },
    });

    const indexedFiles = new Map<string, IndexedFileSnapshot>();
    for (const file of dbFiles) {
      indexedFiles.set(file.path, file);
    }

    const knownSymbolsByFile = new Map<string, Set<string>>();
    const relevantFunctions: string[] = [];

    try {
      const structure = await structureService.getStructureAnalysis(params.repositoryId);
      for (const sym of structure.symbols) {
        const set = knownSymbolsByFile.get(sym.filePath) ?? new Set<string>();
        set.add(sym.name);
        knownSymbolsByFile.set(sym.filePath, set);

        if (candidatePaths.has(sym.filePath) && relevantFunctions.length < 20) {
          relevantFunctions.push(sym.name);
        }
      }
    } catch {
      // Structure may be empty for unindexed repos
    }

    const totalRepositoryFiles = await prisma.indexedFile.count({
      where: { repositoryId: params.repositoryId },
    });

    return {
      searchQuery,
      semanticMatches,
      indexedFiles,
      knownSymbolsByFile,
      relevantFunctions,
      totalRepositoryFiles,
    };
  }
}

export const contextRetrievalService = new ContextRetrievalService();
