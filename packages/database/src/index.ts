import { PrismaClient } from "./generated/prisma";
import { randomUUID } from "crypto";

declare global {
  // eslint-disable-next-line no-var
  var __repomatePrisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__repomatePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__repomatePrisma = prisma;
}

export * from "./generated/prisma";

export interface VectorSearchRow {
  chunkId: string;
  filePath: string;
  symbolName: string;
  symbolKind: string;
  language: string;
  directory: string;
  lineStart: number;
  lineEnd: number;
  summary: string;
  content: string;
  similarity: number;
}

/**
 * Formats a numeric vector array into the pgvector literal string '[0.1,0.2,...]'.
 */
export function formatPgVector(vector: number[]): string {
  return `[${vector.map((n) => (Number.isFinite(n) ? n.toFixed(6) : "0")).join(",")}]`;
}

/**
 * Inserts or updates a pgvector embedding row for a given code chunk.
 */
export async function upsertCodeEmbedding(params: {
  repositoryId: string;
  chunkId: string;
  model: string;
  dimensions: number;
  vector: number[];
}): Promise<void> {
  const vectorLiteral = formatPgVector(params.vector);
  const id = randomUUID();

  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "CodeEmbedding" ("id", "repositoryId", "chunkId", "model", "dimensions", "vector", "createdAt")
    VALUES ($1, $2, $3, $4, $5, $6::vector, NOW())
    ON CONFLICT ("chunkId")
    DO UPDATE SET
      "model" = EXCLUDED."model",
      "dimensions" = EXCLUDED."dimensions",
      "vector" = EXCLUDED."vector"
    `,
    id,
    params.repositoryId,
    params.chunkId,
    params.model,
    params.dimensions,
    vectorLiteral
  );
}

/**
 * Inserts or updates multiple pgvector embedding rows in a single batch SQL statement.
 */
export async function upsertCodeEmbeddingsBatch(
  items: Array<{
    repositoryId: string;
    chunkId: string;
    model: string;
    dimensions: number;
    vector: number[];
  }>
): Promise<void> {
  if (items.length === 0) return;

  const placeholders: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  for (const item of items) {
    placeholders.push(
      `($${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3}, $${idx + 4}, $${idx + 5}::vector, NOW())`
    );
    values.push(
      randomUUID(),
      item.repositoryId,
      item.chunkId,
      item.model,
      item.dimensions,
      formatPgVector(item.vector)
    );
    idx += 6;
  }

  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "CodeEmbedding" ("id", "repositoryId", "chunkId", "model", "dimensions", "vector", "createdAt")
    VALUES ${placeholders.join(", ")}
    ON CONFLICT ("chunkId")
    DO UPDATE SET
      "model" = EXCLUDED."model",
      "dimensions" = EXCLUDED."dimensions",
      "vector" = EXCLUDED."vector"
    `,
    ...values
  );
}

/**
 * Performs cosine similarity search over CodeEmbedding using pgvector (<=>).
 */
export async function querySimilarCodeChunks(params: {
  repositoryId: string;
  queryVector: number[];
  languages?: string[];
  directories?: string[];
  symbolKinds?: string[];
  minScore?: number;
  limit?: number;
}): Promise<VectorSearchRow[]> {
  const vectorLiteral = formatPgVector(params.queryVector);
  const limit = params.limit ?? 20;
  const minScore = params.minScore ?? 0;

  const conditions: string[] = [`ce."repositoryId" = $1`];
  const values: unknown[] = [params.repositoryId, vectorLiteral];
  let idx = 3;

  if (params.languages && params.languages.length > 0) {
    conditions.push(`cc."language" = ANY($${idx}::text[])`);
    values.push(params.languages);
    idx += 1;
  }

  if (params.directories && params.directories.length > 0) {
    conditions.push(`cc."directory" = ANY($${idx}::text[])`);
    values.push(params.directories);
    idx += 1;
  }

  if (params.symbolKinds && params.symbolKinds.length > 0) {
    conditions.push(`cc."symbolKind"::text = ANY($${idx}::text[])`);
    values.push(params.symbolKinds);
    idx += 1;
  }

  values.push(minScore);
  const minScoreIdx = idx;
  idx += 1;

  values.push(limit);
  const limitIdx = idx;

  const sql = `
    SELECT
      cc."id" AS "chunkId",
      cc."filePath" AS "filePath",
      cc."symbolName" AS "symbolName",
      cc."symbolKind"::text AS "symbolKind",
      cc."language" AS "language",
      cc."directory" AS "directory",
      cc."lineStart" AS "lineStart",
      cc."lineEnd" AS "lineEnd",
      cc."summary" AS "summary",
      cc."content" AS "content",
      (1 - (ce."vector" <=> $2::vector))::double precision AS "similarity"
    FROM "CodeEmbedding" ce
    INNER JOIN "CodeChunk" cc ON cc."id" = ce."chunkId"
    WHERE ${conditions.join(" AND ")}
      AND (1 - (ce."vector" <=> $2::vector)) >= $${minScoreIdx}
    ORDER BY ce."vector" <=> $2::vector ASC
    LIMIT $${limitIdx}
  `;

  return prisma.$queryRawUnsafe<VectorSearchRow[]>(sql, ...values);
}
