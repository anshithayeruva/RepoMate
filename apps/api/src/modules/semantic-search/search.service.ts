import crypto from "crypto";
import { prisma, querySimilarCodeChunks, upsertCodeEmbeddingsBatch } from "@repomate/database";
import type {
  SemanticSearchFilters,
  SemanticSearchResponse,
  SemanticSearchResult,
  SymbolKind,
} from "@repomate/shared";
import { env } from "../../config/env";
import { NotFoundError } from "../../utils/errors";
import { logger } from "../../utils/logger";

export class SearchService {
  public async generateEmbedding(text: string): Promise<number[]> {
    const trimmed = text.trim().slice(0, 8000);

    if (env.OPENAI_API_KEY) {
      try {
        const res = await fetch("https://api.openai.com/v1/embeddings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: env.EMBEDDING_MODEL,
            input: trimmed,
            dimensions: env.EMBEDDING_DIMENSIONS,
          }),
        });

        if (res.ok) {
          const body = (await res.json()) as { data?: Array<{ embedding: number[] }> };
          const vec = body.data?.[0]?.embedding;
          if (Array.isArray(vec) && vec.length === env.EMBEDDING_DIMENSIONS) {
            return vec;
          }
        }
      } catch (err) {
        logger.warn("OpenAI embedding request failed; falling back to local deterministic vector", {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return this.createDeterministicVector(trimmed, env.EMBEDDING_DIMENSIONS);
  }

  /**
   * Produces a normalized bag-of-tokens + n-gram hash vector when no external embedding API key is configured.
   */
  private createDeterministicVector(text: string, dimensions: number): number[] {
    const vector = new Array<number>(dimensions).fill(0);
    const tokens = text
      .toLowerCase()
      .split(/[^a-z0-9_]+/)
      .filter((t) => t.length >= 2);

    if (tokens.length === 0) {
      vector[0] = 1;
      return vector;
    }

    for (const token of tokens) {
      const hash = crypto.createHash("sha256").update(token).digest();
      const idx1 = hash.readUInt16BE(0) % dimensions;
      const idx2 = hash.readUInt16BE(2) % dimensions;
      const sign1 = hash[4] % 2 === 0 ? 1 : -1;
      const sign2 = hash[5] % 2 === 0 ? 1 : -1;
      vector[idx1] += sign1 * 1.0;
      vector[idx2] += sign2 * 0.5;
    }

    const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
    return vector.map((v) => v / norm);
  }

  public async generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    const cleaned = texts.map((t) => t.trim().slice(0, 8000) || "empty");

    if (env.OPENAI_API_KEY && cleaned.length > 0) {
      try {
        const res = await fetch("https://api.openai.com/v1/embeddings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: env.EMBEDDING_MODEL,
            input: cleaned,
            dimensions: env.EMBEDDING_DIMENSIONS,
          }),
        });

        if (res.ok) {
          const body = (await res.json()) as {
            data?: Array<{ index: number; embedding: number[] }>;
          };
          if (Array.isArray(body.data) && body.data.length === cleaned.length) {
            return body.data
              .sort((a, b) => a.index - b.index)
              .map((d) => d.embedding);
          }
        }
      } catch (err) {
        logger.warn("OpenAI batch embedding request failed; falling back to local vectors", {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return cleaned.map((text) => this.createDeterministicVector(text, env.EMBEDDING_DIMENSIONS));
  }

  public async indexRepositoryEmbeddings(
    repositoryId: string,
    onProgress?: (stored: number, total: number) => Promise<void>
  ): Promise<number> {
    const chunks = await prisma.codeChunk.findMany({
      where: { repositoryId },
      select: {
        id: true,
        filePath: true,
        symbolName: true,
        symbolKind: true,
        summary: true,
        content: true,
      },
    });

    const batchSize = 50;
    const model = env.OPENAI_API_KEY ? env.EMBEDDING_MODEL : "repomate-local-hash-v1";
    let stored = 0;

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const inputs = batch.map(
        (chunk) =>
          `${chunk.symbolKind} ${chunk.symbolName} in ${chunk.filePath}\n${chunk.summary}\n${chunk.content}`
      );
      const vectors = await this.generateEmbeddingsBatch(inputs);

      await upsertCodeEmbeddingsBatch(
        batch.map((chunk, idx) => ({
          repositoryId,
          chunkId: chunk.id,
          model,
          dimensions: env.EMBEDDING_DIMENSIONS,
          vector: vectors[idx],
        }))
      );

      stored += batch.length;
      if (onProgress) {
        await onProgress(stored, chunks.length);
      }
    }

    return stored;
  }

  public async getSuggestedQueries(repoId: string): Promise<string[]> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const symbols = await prisma.codeSymbol.findMany({
      where: { repositoryId: repo.id, exported: true },
      take: 6,
      orderBy: { complexity: "desc" },
      select: { name: true, module: true, kind: true },
    });

    if (symbols.length === 0) {
      return [
        "How does authentication and token validation work?",
        "Where are API routes and request handlers defined?",
        "How is database access and schema structured?",
      ];
    }

    return symbols.slice(0, 4).map(
      (s) => `How does ${s.name} (${s.kind}) in ${s.module} work?`
    );
  }

  public async semanticCodeSearch(
    repoId: string,
    query: string,
    filters: SemanticSearchFilters = {}
  ): Promise<SemanticSearchResponse> {
    const startMs = Date.now();
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const queryVector = await this.generateEmbedding(query);
    const rows = await querySimilarCodeChunks({
      repositoryId: repo.id,
      queryVector,
      languages: filters.languages,
      directories: filters.directories,
      symbolKinds: filters.symbolKinds,
      minScore: filters.minScore ?? 0,
      limit: filters.limit ?? 20,
    });

    const queryTokens = query
      .toLowerCase()
      .split(/[^a-z0-9_]+/)
      .filter((t) => t.length >= 2);

    const results: SemanticSearchResult[] = rows.map((row) => {
      const haystack = `${row.symbolName} ${row.filePath} ${row.summary} ${row.content}`.toLowerCase();
      const matchedTerms = queryTokens.filter((token) => haystack.includes(token));
      const clampedScore = Number(Math.max(0, Math.min(1, row.similarity)).toFixed(2));

      return {
        id: row.chunkId,
        repoId: repo.id,
        filePath: row.filePath,
        symbolName: row.symbolName,
        symbolKind: row.symbolKind as SymbolKind,
        language: row.language,
        directory: row.directory,
        score: clampedScore,
        lineStart: row.lineStart,
        lineEnd: row.lineEnd,
        summary: row.summary || `${row.symbolKind} ${row.symbolName} in ${row.filePath}`,
        reason:
          matchedTerms.length > 0
            ? `Matched terms (${matchedTerms.slice(0, 4).join(", ")}) with cosine similarity ${clampedScore}`
            : `Semantic vector similarity ${clampedScore} via pgvector`,
        snippet: row.content,
        matchedTerms: Array.from(new Set(matchedTerms)),
      };
    });

    return {
      query,
      repoId: repo.id,
      latencyMs: Date.now() - startMs,
      totalMatches: results.length,
      results,
    };
  }
}

export const searchService = new SearchService();
