import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { prisma } from "@repomate/database";
import {
  createInitialIndexingStages,
  LANGUAGE_COLORS,
  type IndexingLogEntry,
  type IndexingRunSummary,
  type IndexingStage,
  type IndexingStageKey,
  type IndexingStatus,
  type LanguageStat,
  type RepositoryStatus,
} from "@repomate/shared";
import { ConflictError, NotFoundError } from "../../utils/errors";
import { logger } from "../../utils/logger";
import { parserService, type ExtractedImport } from "../code-structure/parser.service";
import { dependencyService } from "../dependencies/dependency.service";
import { githubService } from "../github/github.service";
import { searchService } from "../semantic-search/search.service";
import { detectLanguage, getTopDirectory, isSupportedSourceFile } from "./file-filter";

interface SourceFileSnapshot {
  path: string;
  sizeBytes: number;
  content: string;
}

export class IndexingService {
  private activeJobs = new Set<string>();

  public async getIndexingStatus(repoId: string): Promise<IndexingStatus> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const latestJob = await prisma.indexingJob.findFirst({
      where: { repositoryId: repo.id },
      orderBy: { startedAt: "desc" },
    });

    if (!latestJob) {
      return {
        repoId: repo.id,
        jobId: "pending",
        state: repo.status as RepositoryStatus,
        progress: 0,
        currentStage: "cloning",
        startedAt: repo.updatedAt.toISOString(),
        finishedAt: null,
        filesProcessed: 0,
        totalFiles: repo.totalFiles,
        symbolsExtracted: repo.totalSymbols,
        chunksGenerated: repo.totalChunks,
        embeddingsStored: 0,
        errorsCount: 0,
        warningsCount: 0,
        stages: createInitialIndexingStages(),
        logs: [],
      };
    }

    return {
      repoId: repo.id,
      jobId: latestJob.id,
      state: latestJob.state as RepositoryStatus,
      progress: latestJob.progress,
      currentStage: latestJob.currentStage as IndexingStageKey,
      startedAt: latestJob.startedAt.toISOString(),
      finishedAt: latestJob.finishedAt ? latestJob.finishedAt.toISOString() : null,
      filesProcessed: latestJob.filesProcessed,
      totalFiles: latestJob.totalFiles,
      symbolsExtracted: latestJob.symbolsExtracted,
      chunksGenerated: latestJob.chunksGenerated,
      embeddingsStored: latestJob.embeddingsStored,
      errorsCount: latestJob.errorsCount,
      warningsCount: latestJob.warningsCount,
      stages: Array.isArray(latestJob.stages)
        ? (latestJob.stages as unknown as IndexingStage[])
        : createInitialIndexingStages(),
      logs: Array.isArray(latestJob.logs) ? (latestJob.logs as unknown as IndexingLogEntry[]) : [],
    };
  }

  public async getIndexingHistory(repoId: string): Promise<IndexingRunSummary[]> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const jobs = await prisma.indexingJob.findMany({
      where: {
        repositoryId: repo.id,
        state: { in: ["indexed", "error"] },
      },
      orderBy: { startedAt: "desc" },
      take: 25,
    });

    return jobs.map((job) => ({
      jobId: job.id,
      commitSha: job.commitSha,
      branch: job.branch,
      trigger: job.trigger as IndexingRunSummary["trigger"],
      state: job.state === "error" ? "error" : "indexed",
      startedAt: job.startedAt.toISOString(),
      durationSec: job.durationSec,
      filesChanged: job.filesChanged,
      chunksGenerated: job.chunksGenerated,
    }));
  }

  public async triggerReindex(
    repoId: string,
    options: { branch?: string; trigger?: "manual" | "webhook" | "scheduled"; accessToken?: string } = {}
  ): Promise<{ jobId: string; startedAt: string }> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    if (this.activeJobs.has(repo.id)) {
      throw new ConflictError(`Repository "${repo.fullName}" is already being indexed.`);
    }

    return this.startIndexingJob(repo.id, options);
  }

  public async startIndexingJob(
    repositoryId: string,
    options: { branch?: string; trigger?: "manual" | "webhook" | "scheduled"; accessToken?: string } = {}
  ): Promise<{ jobId: string; startedAt: string }> {
    const repo = await prisma.repository.findUnique({ where: { id: repositoryId } });
    if (!repo) {
      throw new NotFoundError(`Repository "${repositoryId}" not found`);
    }

    const stages = createInitialIndexingStages();
    const startedAt = new Date();
    const branch = options.branch?.trim() || repo.defaultBranch;

    const job = await prisma.indexingJob.create({
      data: {
        repositoryId: repo.id,
        commitSha: repo.lastCommitSha,
        branch,
        trigger: options.trigger ?? "manual",
        state: "indexing",
        progress: 5,
        currentStage: "cloning",
        startedAt,
        stages: stages as unknown as object[],
        logs: [],
      },
    });

    await prisma.repository.update({
      where: { id: repo.id },
      data: { status: "indexing" },
    });

    this.activeJobs.add(repo.id);

    void this.runPipeline(repo.id, job.id, branch, options.accessToken).finally(() => {
      this.activeJobs.delete(repo.id);
    });

    return {
      jobId: job.id,
      startedAt: startedAt.toISOString(),
    };
  }

  private createLog(
    level: IndexingLogEntry["level"],
    stage: IndexingStageKey,
    message: string
  ): IndexingLogEntry {
    const now = new Date();
    return {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now.toISOString().slice(11, 19),
      level,
      stage,
      message,
    };
  }

  private async updateJobProgress(
    jobId: string,
    patch: {
      progress?: number;
      currentStage?: IndexingStageKey;
      state?: RepositoryStatus;
      filesProcessed?: number;
      totalFiles?: number;
      symbolsExtracted?: number;
      chunksGenerated?: number;
      embeddingsStored?: number;
      errorsCount?: number;
      warningsCount?: number;
      stages?: IndexingStage[];
      logs?: IndexingLogEntry[];
      finishedAt?: Date;
      durationSec?: number;
      filesChanged?: number;
      commitSha?: string;
      errorMessage?: string;
    }
  ): Promise<void> {
    await prisma.indexingJob.update({
      where: { id: jobId },
      data: {
        ...patch,
        stages: patch.stages ? (patch.stages as unknown as object[]) : undefined,
        logs: patch.logs ? (patch.logs as unknown as object[]) : undefined,
      },
    });
  }

  private async collectLocalFiles(rootDir: string): Promise<SourceFileSnapshot[]> {
    const results: SourceFileSnapshot[] = [];

    const walk = async (dir: string): Promise<void> => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
        if (entry.isDirectory()) {
          if (!isSupportedSourceFile(`${relPath}/placeholder.ts`)) continue;
          await walk(fullPath);
        } else if (entry.isFile()) {
          const stat = await fs.stat(fullPath);
          if (!isSupportedSourceFile(relPath, stat.size)) continue;
          const content = await fs.readFile(fullPath, "utf8");
          results.push({ path: relPath, sizeBytes: stat.size, content });
        }
      }
    };

    await walk(rootDir);
    return results;
  }

  private async runPipeline(
    repositoryId: string,
    jobId: string,
    branch: string,
    accessToken?: string
  ): Promise<void> {
    const stages = createInitialIndexingStages();
    const logs: IndexingLogEntry[] = [];
    const startedMs = Date.now();
    let warningsCount = 0;

    const setStage = (
      key: IndexingStageKey,
      status: IndexingStage["status"],
      extra: Partial<IndexingStage> = {}
    ): void => {
      const target = stages.find((s) => s.key === key);
      if (target) {
        Object.assign(target, { status, ...extra });
      }
    };

    try {
      const repo = await prisma.repository.findUniqueOrThrow({ where: { id: repositoryId } });

      // Stage 1: Fetch snapshot / metadata
      const stage1Start = Date.now();
      setStage("cloning", "active");
      logs.push(this.createLog("info", "cloning", `Syncing ${repo.fullName} (${branch})...`));
      await this.updateJobProgress(jobId, {
        progress: 10,
        currentStage: "cloning",
        stages,
        logs,
      });

      let snapshots: SourceFileSnapshot[] = [];
      let commitSha = repo.lastCommitSha;
      let commitMessage = repo.lastCommitMessage;

      if (repo.provider === "github") {
        const { owner, repo: repoName } = githubService.parseRepoIdentifier(repo.url);
        const meta = await githubService.getRepositoryMetadata(repo.url, branch, accessToken);
        commitSha = meta.lastCommitSha;
        commitMessage = meta.lastCommitMessage;

        const treeEntries = await githubService.getRepositoryTree(owner, repoName, branch, accessToken);
        const supportedEntries = treeEntries.filter((e) => isSupportedSourceFile(e.path, e.size));

        setStage("cloning", "completed", { durationMs: Date.now() - stage1Start });

        // Stage 2: File Discovery (single-request tarball download with per-file fallback)
        const stage2Start = Date.now();
        setStage("scanning", "active", { totalItems: supportedEntries.length, itemsProcessed: 0 });
        logs.push(
          this.createLog(
            "info",
            "scanning",
            `Discovered ${supportedEntries.length} supported files out of ${treeEntries.length} total blobs.`
          )
        );
        await this.updateJobProgress(jobId, {
          progress: 25,
          currentStage: "scanning",
          totalFiles: supportedEntries.length,
          commitSha,
          stages,
          logs,
        });

        try {
          const archiveFiles = await githubService.getRepositoryArchiveFiles(
            owner,
            repoName,
            branch,
            accessToken
          );
          snapshots = archiveFiles.filter((f) => isSupportedSourceFile(f.path, f.sizeBytes));
          setStage("scanning", "active", {
            itemsProcessed: snapshots.length,
            totalItems: supportedEntries.length,
          });
        } catch (archiveErr) {
          logs.push(
            this.createLog(
              "warn",
              "scanning",
              `Archive download fallback (${archiveErr instanceof Error ? archiveErr.message : "error"}); fetching files in batches...`
            )
          );
          await this.updateJobProgress(jobId, { logs });

          const concurrency = 6;
          for (let i = 0; i < supportedEntries.length; i += concurrency) {
            const batch = supportedEntries.slice(i, i + concurrency);
            const loaded = await Promise.all(
              batch.map(async (entry) => {
                try {
                  const content = await githubService.getFileContent(
                    owner,
                    repoName,
                    entry.path,
                    branch,
                    accessToken
                  );
                  return {
                    path: entry.path,
                    sizeBytes: entry.size ?? Buffer.byteLength(content, "utf8"),
                    content,
                  };
                } catch (err) {
                  warningsCount += 1;
                  logs.push(
                    this.createLog(
                      "warn",
                      "scanning",
                      `Skipped ${entry.path}: ${err instanceof Error ? err.message : "read error"}`
                    )
                  );
                  return null;
                }
              })
            );

            for (const item of loaded) {
              if (item) snapshots.push(item);
            }

            const processedCount = Math.min(i + concurrency, supportedEntries.length);
            setStage("scanning", "active", {
              itemsProcessed: processedCount,
              totalItems: supportedEntries.length,
            });
            await this.updateJobProgress(jobId, {
              filesProcessed: snapshots.length,
              warningsCount,
              progress: Math.min(40, 25 + Math.round((processedCount / Math.max(1, supportedEntries.length)) * 15)),
              stages,
              logs,
            });
          }
        }

        setStage("scanning", "completed", {
          durationMs: Date.now() - stage2Start,
          itemsProcessed: snapshots.length,
          totalItems: snapshots.length,
        });
      } else if (repo.provider === "local") {
        setStage("cloning", "completed", { durationMs: Date.now() - stage1Start });
        const stage2Start = Date.now();
        setStage("scanning", "active");
        snapshots = await this.collectLocalFiles(repo.url);
        setStage("scanning", "completed", {
          durationMs: Date.now() - stage2Start,
          itemsProcessed: snapshots.length,
          totalItems: snapshots.length,
        });
      } else {
        throw new Error(`Provider "${repo.provider}" indexing is not implemented yet.`);
      }

      // Stage 3: AST Parsing (Tree-sitter) & Persistence
      const stage3Start = Date.now();
      setStage("parsing_ast", "active", { totalItems: snapshots.length, itemsProcessed: 0 });
      logs.push(
        this.createLog("info", "parsing_ast", `Parsing ${snapshots.length} files with Tree-sitter...`)
      );
      await this.updateJobProgress(jobId, {
        progress: 45,
        currentStage: "parsing_ast",
        totalFiles: snapshots.length,
        warningsCount,
        stages,
        logs,
      });

      await prisma.codeEmbedding.deleteMany({ where: { repositoryId: repo.id } });
      await prisma.codeChunk.deleteMany({ where: { repositoryId: repo.id } });
      await prisma.codeSymbol.deleteMany({ where: { repositoryId: repo.id } });
      await prisma.fileDependency.deleteMany({ where: { repositoryId: repo.id } });
      await prisma.indexedFile.deleteMany({ where: { repositoryId: repo.id } });

      let totalLines = 0;
      let totalSymbols = 0;
      let totalChunks = 0;
      const langStatsMap = new Map<string, { files: number; lines: number }>();

      const parsedFiles: Array<{
        path: string;
        name: string;
        directory: string;
        language: string;
        sizeBytes: number;
        lines: number;
        symbolCount: number;
        contentHash: string;
        content: string;
        symbols: Awaited<ReturnType<typeof parserService.parseSource>>["symbols"];
        chunks: Awaited<ReturnType<typeof parserService.parseSource>>["chunks"];
        imports: ExtractedImport[];
      }> = [];

      for (let i = 0; i < snapshots.length; i += 1) {
        const snap = snapshots[i];
        const safeContent = snap.content.replace(/\0/g, "");
        const language = detectLanguage(snap.path);
        const directory = getTopDirectory(snap.path);
        const linesCount = safeContent ? safeContent.split(/\r?\n/).length : 0;
        const contentHash = crypto.createHash("sha256").update(safeContent).digest("hex");

        totalLines += linesCount;
        const langEntry = langStatsMap.get(language) ?? { files: 0, lines: 0 };
        langEntry.files += 1;
        langEntry.lines += linesCount;
        langStatsMap.set(language, langEntry);

        const parsed = await parserService.parseSource(snap.path, safeContent, language);
        totalSymbols += parsed.symbols.length;
        totalChunks += parsed.chunks.length;

        parsedFiles.push({
          path: snap.path,
          name: path.posix.basename(snap.path),
          directory,
          language,
          sizeBytes: snap.sizeBytes,
          lines: linesCount,
          symbolCount: parsed.symbols.length,
          contentHash,
          content: safeContent,
          symbols: parsed.symbols,
          chunks: parsed.chunks,
          imports: parsed.imports,
        });

        if ((i + 1) % 40 === 0 || i + 1 === snapshots.length) {
          setStage("parsing_ast", "active", {
            itemsProcessed: i + 1,
            totalItems: snapshots.length,
          });
          await this.updateJobProgress(jobId, {
            filesProcessed: i + 1,
            symbolsExtracted: totalSymbols,
            chunksGenerated: totalChunks,
            progress: Math.min(62, 45 + Math.round(((i + 1) / Math.max(1, snapshots.length)) * 17)),
            stages,
          });
        }
      }

      const fileBatchSize = 100;
      for (let i = 0; i < parsedFiles.length; i += fileBatchSize) {
        const batch = parsedFiles.slice(i, i + fileBatchSize);
        await prisma.indexedFile.createMany({
          data: batch.map((f) => ({
            repositoryId: repo.id,
            path: f.path,
            name: f.name,
            directory: f.directory,
            language: f.language,
            sizeBytes: f.sizeBytes,
            lines: f.lines,
            symbolCount: f.symbolCount,
            contentHash: f.contentHash,
            content: f.content,
            indexed: true,
          })),
          skipDuplicates: true,
        });
      }

      const insertedFiles = await prisma.indexedFile.findMany({
        where: { repositoryId: repo.id },
        select: { id: true, path: true },
      });
      const pathToFileId = new Map<string, string>(
        insertedFiles.map((f: { id: string; path: string }) => [f.path, f.id])
      );

      const symbolRows: Array<{
        repositoryId: string;
        fileId: string;
        name: string;
        kind: "class" | "function" | "interface" | "type" | "hook" | "component" | "service" | "constant";
        filePath: string;
        module: string;
        lineStart: number;
        lineEnd: number;
        complexity: number;
        exported: boolean;
        signature: string;
        description: string;
        referencesCount: number;
      }> = [];

      const chunkRows: Array<{
        repositoryId: string;
        fileId: string;
        filePath: string;
        symbolName: string;
        symbolKind: "class" | "function" | "interface" | "type" | "hook" | "component" | "service" | "constant";
        language: string;
        directory: string;
        lineStart: number;
        lineEnd: number;
        content: string;
        summary: string;
        tokenCount: number;
      }> = [];

      const fileImports: Array<{ fileId: string; filePath: string; imports: ExtractedImport[] }> = [];

      for (const f of parsedFiles) {
        const fileId = pathToFileId.get(f.path);
        if (!fileId) continue;

        for (const sym of f.symbols) {
          symbolRows.push({
            repositoryId: repo.id,
            fileId,
            name: sym.name,
            kind: sym.kind,
            filePath: f.path,
            module: f.directory,
            lineStart: sym.lineStart,
            lineEnd: sym.lineEnd,
            complexity: sym.complexity,
            exported: sym.exported,
            signature: sym.signature.replace(/\0/g, ""),
            description: sym.description,
            referencesCount: 0,
          });
        }

        for (const chunk of f.chunks) {
          chunkRows.push({
            repositoryId: repo.id,
            fileId,
            filePath: f.path,
            symbolName: chunk.symbolName,
            symbolKind: chunk.symbolKind,
            language: f.language,
            directory: f.directory,
            lineStart: chunk.lineStart,
            lineEnd: chunk.lineEnd,
            content: chunk.content.replace(/\0/g, ""),
            summary: chunk.summary,
            tokenCount: chunk.tokenCount,
          });
        }

        fileImports.push({ fileId, filePath: f.path, imports: f.imports });
      }

      const rowBatchSize = 500;
      for (let i = 0; i < symbolRows.length; i += rowBatchSize) {
        await prisma.codeSymbol.createMany({ data: symbolRows.slice(i, i + rowBatchSize) });
      }
      for (let i = 0; i < chunkRows.length; i += rowBatchSize) {
        await prisma.codeChunk.createMany({ data: chunkRows.slice(i, i + rowBatchSize) });
      }

      await this.updateJobProgress(jobId, {
        progress: 70,
        filesProcessed: snapshots.length,
        symbolsExtracted: totalSymbols,
        chunksGenerated: totalChunks,
        stages,
      });

      setStage("parsing_ast", "completed", {
        durationMs: Date.now() - stage3Start,
        itemsProcessed: snapshots.length,
        totalItems: snapshots.length,
      });

      // Stage 4: Build Dependency Graph
      const stage4Start = Date.now();
      setStage("building_graph", "active");
      logs.push(this.createLog("info", "building_graph", "Building module dependency graph..."));
      await this.updateJobProgress(jobId, {
        progress: 75,
        currentStage: "building_graph",
        stages,
        logs,
      });

      const { dependencyCount, circularDepsCount } = await dependencyService.buildAndPersistGraph(
        repo.id,
        fileImports
      );

      setStage("building_graph", "completed", {
        durationMs: Date.now() - stage4Start,
        itemsProcessed: dependencyCount,
        totalItems: dependencyCount,
      });

      // Stage 5: Generate & Store pgvector Embeddings
      const stage5Start = Date.now();
      setStage("embedding", "active", { totalItems: totalChunks, itemsProcessed: 0 });
      logs.push(
        this.createLog("info", "embedding", `Generating pgvector embeddings for ${totalChunks} chunks...`)
      );
      await this.updateJobProgress(jobId, {
        progress: 85,
        currentStage: "embedding",
        stages,
        logs,
      });

      const embeddingsStored = await searchService.indexRepositoryEmbeddings(
        repo.id,
        async (stored, total) => {
          setStage("embedding", "active", { itemsProcessed: stored, totalItems: total });
          await this.updateJobProgress(jobId, {
            embeddingsStored: stored,
            progress: Math.min(98, 85 + Math.round((stored / Math.max(1, total)) * 13)),
            stages,
          });
        }
      );
      setStage("embedding", "completed", {
        durationMs: Date.now() - stage5Start,
        itemsProcessed: embeddingsStored,
        totalItems: totalChunks,
      });

      const languages: LanguageStat[] = Array.from(langStatsMap.entries())
        .map(([language, stats]) => ({
          language,
          percentage: totalLines > 0 ? Math.max(1, Math.round((stats.lines / totalLines) * 100)) : 0,
          files: stats.files,
          lines: stats.lines,
          color: LANGUAGE_COLORS[language] ?? "#9FB4C7",
        }))
        .sort((a, b) => b.lines - a.lines);

      const primaryLanguage = languages[0]?.language ?? repo.primaryLanguage;
      const finishedAt = new Date();
      const durationSec = Math.max(1, Math.round((Date.now() - startedMs) / 1000));

      logs.push(
        this.createLog(
          "success",
          "completed",
          `Indexing completed: ${snapshots.length} files, ${totalSymbols} symbols, ${totalChunks} chunks, ${dependencyCount} dependencies.`
        )
      );

      await prisma.repository.update({
        where: { id: repo.id },
        data: {
          status: "indexed",
          primaryLanguage,
          languages: languages as unknown as object[],
          totalFiles: snapshots.length,
          totalLines,
          totalSymbols,
          totalChunks,
          dependencyCount,
          circularDepsCount,
          lastCommitSha: commitSha,
          lastCommitMessage: commitMessage,
          lastIndexedAt: finishedAt,
        },
      });

      await this.updateJobProgress(jobId, {
        state: "indexed",
        progress: 100,
        currentStage: "completed",
        filesProcessed: snapshots.length,
        totalFiles: snapshots.length,
        symbolsExtracted: totalSymbols,
        chunksGenerated: totalChunks,
        embeddingsStored,
        warningsCount,
        filesChanged: snapshots.length,
        finishedAt,
        durationSec,
        stages,
        logs,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown indexing error";
      logger.error("Repository indexing pipeline failed", { repositoryId, jobId, message });

      const activeStage = stages.find((s) => s.status === "active");
      if (activeStage) {
        activeStage.status = "failed";
      }
      logs.push(this.createLog("error", "failed", message));

      const finishedAt = new Date();
      await prisma.repository.update({
        where: { id: repositoryId },
        data: { status: "error" },
      });

      await this.updateJobProgress(jobId, {
        state: "error",
        currentStage: "failed",
        errorsCount: 1,
        warningsCount,
        finishedAt,
        durationSec: Math.max(1, Math.round((Date.now() - startedMs) / 1000)),
        errorMessage: message,
        stages,
        logs,
      });
    }
  }
}

export const indexingService = new IndexingService();
