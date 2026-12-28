import path from "path";
import { prisma } from "@repomate/database";
import type {
  DependencyEdge,
  DependencyGraph,
  DependencyLookupResult,
  DependencyNode,
  DependencyNodeLayer,
} from "@repomate/shared";
import { BadRequestError, NotFoundError } from "../../utils/errors";
import type { ExtractedImport } from "../code-structure/parser.service";

const RESOLVE_EXTENSIONS = ["", ".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs", ".py"];

export class DependencyService {
  public resolveImportTarget(
    sourcePath: string,
    specifier: string,
    indexedPaths: Set<string>
  ): { targetPath: string; targetType: "internal" | "external" } {
    if (specifier.startsWith(".") || specifier.startsWith("@/")) {
      const baseDir = specifier.startsWith("@/")
        ? "src"
        : path.posix.dirname(sourcePath.replace(/\\/g, "/"));
      const rawRel = specifier.startsWith("@/") ? specifier.slice(2) : specifier;
      const candidateBase = path.posix.normalize(path.posix.join(baseDir, rawRel));

      for (const ext of RESOLVE_EXTENSIONS) {
        const candidate = `${candidateBase}${ext}`;
        if (indexedPaths.has(candidate)) {
          return { targetPath: candidate, targetType: "internal" };
        }
      }

      for (const ext of [".ts", ".tsx", ".js", ".jsx", ".py"]) {
        const indexCandidate = path.posix.join(candidateBase, `index${ext}`);
        if (indexedPaths.has(indexCandidate)) {
          return { targetPath: indexCandidate, targetType: "internal" };
        }
      }

      return { targetPath: candidateBase, targetType: "internal" };
    }

    const pkgName = specifier.startsWith("@")
      ? specifier.split("/").slice(0, 2).join("/")
      : specifier.split("/")[0];

    return { targetPath: pkgName || specifier, targetType: "external" };
  }

  public inferLayer(filePath: string, targetType: "internal" | "external"): DependencyNodeLayer {
    if (targetType === "external") return "external";
    const lower = filePath.toLowerCase();
    if (/(components|ui|pages|app|views|styles)\b/.test(lower)) return "ui";
    if (/(hooks|features|modules)\b/.test(lower)) return "feature";
    if (/(services|controllers|routes|api)\b/.test(lower)) return "service";
    if (/(models|domain|types|schemas|entities)\b/.test(lower)) return "domain";
    return "infra";
  }

  public findCircularCycles(edges: Array<{ source: string; target: string }>): string[][] {
    const adjacency = new Map<string, string[]>();
    for (const edge of edges) {
      const list = adjacency.get(edge.source) ?? [];
      list.push(edge.target);
      adjacency.set(edge.source, list);
    }

    const visited = new Set<string>();
    const stack = new Set<string>();
    const pathStack: string[] = [];
    const cycles: string[][] = [];
    const seenCycleKeys = new Set<string>();

    const dfs = (node: string): void => {
      visited.add(node);
      stack.add(node);
      pathStack.push(node);

      for (const neighbor of adjacency.get(node) ?? []) {
        if (!visited.has(neighbor)) {
          dfs(neighbor);
        } else if (stack.has(neighbor)) {
          const idx = pathStack.indexOf(neighbor);
          if (idx !== -1) {
            const cycle = [...pathStack.slice(idx), neighbor];
            const key = [...cycle].sort().join("|");
            if (!seenCycleKeys.has(key) && cycles.length < 20) {
              seenCycleKeys.add(key);
              cycles.push(cycle);
            }
          }
        }
      }

      pathStack.pop();
      stack.delete(node);
    };

    for (const node of adjacency.keys()) {
      if (!visited.has(node)) {
        dfs(node);
      }
    }

    return cycles;
  }

  public async buildAndPersistGraph(
    repositoryId: string,
    fileImports: Array<{
      fileId: string;
      filePath: string;
      imports: ExtractedImport[];
    }>
  ): Promise<{ dependencyCount: number; circularDepsCount: number }> {
    const files = await prisma.indexedFile.findMany({
      where: { repositoryId },
      select: { id: true, path: true },
    });

    const pathToId = new Map(files.map((f) => [f.path, f.id]));
    const indexedPaths = new Set(files.map((f) => f.path));

    const edgeMap = new Map<
      string,
      {
        sourceFileId: string;
        targetFileId: string | null;
        sourcePath: string;
        targetPath: string;
        targetType: "internal" | "external";
        kind: "import" | "type_import" | "dynamic" | "runtime";
        weight: number;
      }
    >();

    for (const entry of fileImports) {
      for (const imp of entry.imports) {
        const { targetPath, targetType } = this.resolveImportTarget(
          entry.filePath,
          imp.specifier,
          indexedPaths
        );
        if (targetPath === entry.filePath) continue;

        const prismaKind = imp.kind === "type-import" ? "type_import" : imp.kind;
        const key = `${entry.filePath}::${targetPath}::${prismaKind}`;
        const existing = edgeMap.get(key);
        if (existing) {
          existing.weight += 1;
        } else {
          edgeMap.set(key, {
            sourceFileId: entry.fileId,
            targetFileId: pathToId.get(targetPath) ?? null,
            sourcePath: entry.filePath,
            targetPath,
            targetType,
            kind: prismaKind,
            weight: 1,
          });
        }
      }
    }

    const internalEdges = Array.from(edgeMap.values())
      .filter((e) => e.targetType === "internal")
      .map((e) => ({ source: e.sourcePath, target: e.targetPath }));

    const cycles = this.findCircularCycles(internalEdges);
    const circularEdgeSet = new Set<string>();
    for (const cycle of cycles) {
      for (let i = 0; i < cycle.length - 1; i += 1) {
        circularEdgeSet.add(`${cycle[i]}->${cycle[i + 1]}`);
      }
    }

    await prisma.fileDependency.deleteMany({ where: { repositoryId } });

    const records = Array.from(edgeMap.values()).map((edge) => ({
      repositoryId,
      sourceFileId: edge.sourceFileId,
      targetFileId: edge.targetFileId,
      sourcePath: edge.sourcePath,
      targetPath: edge.targetPath,
      targetType: edge.targetType,
      kind: edge.kind,
      weight: edge.weight,
      isCircular: circularEdgeSet.has(`${edge.sourcePath}->${edge.targetPath}`),
    }));

    if (records.length > 0) {
      await prisma.fileDependency.createMany({ data: records, skipDuplicates: true });
    }

    return {
      dependencyCount: records.length,
      circularDepsCount: cycles.length,
    };
  }

  public async getDependencyGraph(repoId: string): Promise<DependencyGraph> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const [files, dbDeps] = await Promise.all([
      prisma.indexedFile.findMany({
        where: { repositoryId: repo.id },
        select: { path: true, language: true, lines: true },
      }),
      prisma.fileDependency.findMany({
        where: { repositoryId: repo.id },
      }),
    ]);

    const fileMeta = new Map(files.map((f) => [f.path, f]));
    const inDegreeMap = new Map<string, number>();
    const outDegreeMap = new Map<string, number>();
    const circularNodeSet = new Set<string>();
    const nodeTypeMap = new Map<string, "internal" | "external">();

    for (const file of files) {
      nodeTypeMap.set(file.path, "internal");
    }

    for (const dep of dbDeps) {
      outDegreeMap.set(dep.sourcePath, (outDegreeMap.get(dep.sourcePath) ?? 0) + 1);
      inDegreeMap.set(dep.targetPath, (inDegreeMap.get(dep.targetPath) ?? 0) + 1);
      nodeTypeMap.set(dep.sourcePath, "internal");
      if (!nodeTypeMap.has(dep.targetPath)) {
        nodeTypeMap.set(dep.targetPath, dep.targetType);
      }
      if (dep.isCircular) {
        circularNodeSet.add(dep.sourcePath);
        circularNodeSet.add(dep.targetPath);
      }
    }

    const layerOrder: Record<DependencyNodeLayer, number> = {
      ui: 0,
      feature: 1,
      service: 2,
      domain: 3,
      infra: 4,
      external: 5,
    };

    const layerCounts = new Map<DependencyNodeLayer, number>();
    const nodes: DependencyNode[] = Array.from(nodeTypeMap.entries()).map(([nodePath, type]) => {
      const layer = this.inferLayer(nodePath, type);
      const colIndex = layerOrder[layer];
      const rowIndex = layerCounts.get(layer) ?? 0;
      layerCounts.set(layer, rowIndex + 1);
      const meta = fileMeta.get(nodePath);

      return {
        id: nodePath,
        label: nodePath.split("/").pop() || nodePath,
        path: nodePath,
        layer,
        type,
        language: meta?.language,
        lines: meta?.lines,
        inDegree: inDegreeMap.get(nodePath) ?? 0,
        outDegree: outDegreeMap.get(nodePath) ?? 0,
        isCircular: circularNodeSet.has(nodePath),
        x: 120 + colIndex * 220,
        y: 80 + rowIndex * 90,
      };
    });

    const edges: DependencyEdge[] = dbDeps.map((dep) => ({
      id: dep.id,
      source: dep.sourcePath,
      target: dep.targetPath,
      kind: dep.kind === "type_import" ? "type-import" : dep.kind,
      weight: dep.weight,
      isCircular: dep.isCircular,
    }));

    const internalEdges = edges
      .filter((e) => nodeTypeMap.get(e.target) === "internal")
      .map((e) => ({ source: e.source, target: e.target }));
    const circularCycles = this.findCircularCycles(internalEdges);

    return {
      repoId: repo.id,
      generatedAt: (repo.lastIndexedAt ?? repo.updatedAt).toISOString(),
      totalNodes: nodes.length,
      totalEdges: edges.length,
      circularCycles,
      externalPackages: nodes.filter((n) => n.type === "external").length,
      maxDepth: Math.max(1, Math.min(nodes.length, 6)),
      nodes,
      edges,
    };
  }

  public async lookupFileDependencies(
    repoId: string,
    filePath: string
  ): Promise<DependencyLookupResult> {
    if (!filePath.trim()) {
      throw new BadRequestError("Query parameter 'path' is required");
    }

    const graph = await this.getDependencyGraph(repoId);
    const nodeMap = new Map(graph.nodes.map((n) => [n.path, n]));

    const dependencies = graph.edges
      .filter((e) => e.source === filePath)
      .map((e) => nodeMap.get(e.target))
      .filter((n): n is DependencyNode => Boolean(n));

    const dependents = graph.edges
      .filter((e) => e.target === filePath)
      .map((e) => nodeMap.get(e.source))
      .filter((n): n is DependencyNode => Boolean(n));

    return {
      repoId: graph.repoId,
      filePath,
      dependencies,
      dependents,
    };
  }
}

export const dependencyService = new DependencyService();
