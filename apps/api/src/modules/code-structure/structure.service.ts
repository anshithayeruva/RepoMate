import { prisma } from "@repomate/database";
import type {
  CodeSymbol,
  LanguageStat,
  StructureAnalysis,
  StructureModule,
  SymbolKind,
} from "@repomate/shared";
import { NotFoundError } from "../../utils/errors";

export class StructureService {
  public async getStructureAnalysis(repoId: string): Promise<StructureAnalysis> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const [files, dbSymbols] = await Promise.all([
      prisma.indexedFile.findMany({
        where: { repositoryId: repo.id },
        select: {
          path: true,
          directory: true,
          language: true,
          lines: true,
          symbolCount: true,
        },
      }),
      prisma.codeSymbol.findMany({
        where: { repositoryId: repo.id },
        orderBy: [{ complexity: "desc" }, { name: "asc" }],
      }),
    ]);

    const symbols: CodeSymbol[] = dbSymbols.map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.kind as SymbolKind,
      filePath: s.filePath,
      module: s.module,
      lineStart: s.lineStart,
      lineEnd: s.lineEnd,
      complexity: s.complexity,
      exported: s.exported,
      signature: s.signature,
      description: s.description,
      referencesCount: s.referencesCount,
    }));

    const breakdownMap = new Map<SymbolKind, number>();
    let totalComplexity = 0;
    let highComplexityCount = 0;

    for (const sym of symbols) {
      breakdownMap.set(sym.kind, (breakdownMap.get(sym.kind) ?? 0) + 1);
      totalComplexity += sym.complexity;
      if (sym.complexity >= 10) highComplexityCount += 1;
    }

    const symbolBreakdown = Array.from(breakdownMap.entries())
      .map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => b.count - a.count);

    const moduleGroups = new Map<
      string,
      {
        files: number;
        lines: number;
        symbols: CodeSymbol[];
        languages: Set<string>;
        entrypoints: string[];
      }
    >();

    for (const file of files) {
      const modKey = file.directory || "root";
      const existing = moduleGroups.get(modKey) ?? {
        files: 0,
        lines: 0,
        symbols: [],
        languages: new Set<string>(),
        entrypoints: [],
      };
      existing.files += 1;
      existing.lines += file.lines;
      existing.languages.add(file.language);
      if (/index\.(ts|tsx|js|jsx)|main\.(ts|py|go)|server\.ts/i.test(file.path)) {
        existing.entrypoints.push(file.path);
      }
      moduleGroups.set(modKey, existing);
    }

    for (const sym of symbols) {
      const mod = moduleGroups.get(sym.module);
      if (mod) {
        mod.symbols.push(sym);
      }
    }

    const modules: StructureModule[] = Array.from(moduleGroups.entries()).map(([modPath, data]) => {
      const complexities = data.symbols.map((s) => s.complexity);
      const avgComplexity =
        complexities.length > 0
          ? Number((complexities.reduce((acc, c) => acc + c, 0) / complexities.length).toFixed(1))
          : 1;
      const maxComplexity = complexities.length > 0 ? Math.max(...complexities) : 1;
      const health: StructureModule["health"] =
        maxComplexity >= 15 || avgComplexity >= 8
          ? "complex"
          : maxComplexity >= 8 || avgComplexity >= 4
            ? "attention"
            : "clean";

      return {
        id: `mod-${modPath.replace(/[^a-zA-Z0-9_-]/g, "-")}`,
        name: modPath.split("/").pop() || modPath,
        path: modPath,
        role: `${data.files} source file${data.files === 1 ? "" : "s"}`,
        files: data.files,
        lines: data.lines,
        symbols: data.symbols.length,
        avgComplexity,
        maxComplexity,
        languages: Array.from(data.languages),
        entrypoints: data.entrypoints.slice(0, 5),
        health,
      };
    });

    const languages = Array.isArray(repo.languages) ? (repo.languages as unknown as LanguageStat[]) : [];

    return {
      repoId: repo.id,
      analyzedAt: (repo.lastIndexedAt ?? repo.updatedAt).toISOString(),
      totalModules: modules.length,
      totalFiles: repo.totalFiles,
      totalLines: repo.totalLines,
      totalSymbols: symbols.length,
      averageComplexity:
        symbols.length > 0 ? Number((totalComplexity / symbols.length).toFixed(1)) : 0,
      highComplexityCount,
      languages,
      symbolBreakdown,
      modules,
      symbols,
    };
  }
}

export const structureService = new StructureService();
