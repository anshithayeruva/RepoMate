import { prisma } from "@repomate/database";
import type {
  AffectedModule,
  ImpactAnalysis,
  ImpactGraphEdge,
  ImpactGraphNode,
  ImpactLevel,
} from "@repomate/shared";
import { NotFoundError } from "../../../utils/errors";
import { dependencyService } from "../../dependencies/dependency.service";
import { getTopDirectory } from "../../indexing/file-filter";
import { buildImpactAnalysisDto } from "../utils/investigation-mapper";

export class ImpactService {
  public async computeImpactFromDependencyGraph(params: {
    repositoryId: string;
    seedFiles: string[];
  }): Promise<{
    modules: AffectedModule[];
    graphNodes: ImpactGraphNode[];
    graphEdges: ImpactGraphEdge[];
  }> {
    const seedSet = new Set(params.seedFiles.filter(Boolean));
    if (seedSet.size === 0) {
      return { modules: [], graphNodes: [], graphEdges: [] };
    }

    let graph;
    try {
      graph = await dependencyService.getDependencyGraph(params.repositoryId);
    } catch {
      graph = null;
    }

    const reverseAdj = new Map<string, string[]>();
    if (graph) {
      for (const edge of graph.edges) {
        const list = reverseAdj.get(edge.target) ?? [];
        list.push(edge.source);
        reverseAdj.set(edge.target, list);
      }
    }

    const directDependents = new Set<string>();
    const indirectDependents = new Set<string>();

    for (const seed of seedSet) {
      for (const dep of reverseAdj.get(seed) ?? []) {
        if (!seedSet.has(dep)) {
          directDependents.add(dep);
        }
      }
    }

    for (const direct of directDependents) {
      for (const dep of reverseAdj.get(direct) ?? []) {
        if (!seedSet.has(dep) && !directDependents.has(dep)) {
          indirectDependents.add(dep);
        }
      }
    }

    const allImpactedPaths = new Set<string>([
      ...seedSet,
      ...directDependents,
      ...indirectDependents,
    ]);

    const symbols = await prisma.codeSymbol.findMany({
      where: {
        repositoryId: params.repositoryId,
        filePath: { in: Array.from(allImpactedPaths) },
      },
      select: { filePath: true, name: true },
    });

    const functionsByFile = new Map<string, string[]>();
    for (const sym of symbols) {
      const list = functionsByFile.get(sym.filePath) ?? [];
      if (list.length < 8) list.push(sym.name);
      functionsByFile.set(sym.filePath, list);
    }

    const modules: AffectedModule[] = [];
    for (const filePath of allImpactedPaths) {
      const isRoot = seedSet.has(filePath);
      const isDirect = isRoot || directDependents.has(filePath);
      const impactLevel: ImpactLevel = isRoot
        ? "high"
        : directDependents.has(filePath)
          ? "medium"
          : "low";
      const moduleDir = getTopDirectory(filePath);
      const relatedDeps = (reverseAdj.get(filePath) ?? []).slice(0, 8);

      modules.push({
        id: `mod-${filePath.replace(/[^a-zA-Z0-9_-]/g, "-")}`,
        name: moduleDir,
        filePath,
        description: `Module "${moduleDir}" (${filePath.split("/").pop() ?? filePath})`,
        whyAffected: isRoot
          ? "Identified as a primary candidate file for the reported issue."
          : isDirect
            ? "Potentially affected: directly imports a candidate root-cause file."
            : "Potentially affected: transitively depends on a directly affected module.",
        impactLevel,
        dependencyType: isDirect ? "direct" : "indirect",
        relatedDependencies: relatedDeps,
        relatedFunctions: functionsByFile.get(filePath) ?? [],
        evidence: isRoot
          ? "Matched during bug analysis and root-cause evidence verification."
          : `Reverse dependency edge in Module 1 dependency graph.`,
      });
    }

    const graphNodes: ImpactGraphNode[] = Array.from(allImpactedPaths)
      .slice(0, 40)
      .map((filePath) => ({
        id: filePath,
        label: filePath.split("/").pop() ?? filePath,
        filePath,
        impactLevel: seedSet.has(filePath)
          ? "high"
          : directDependents.has(filePath)
            ? "medium"
            : "low",
        isRootCause: seedSet.has(filePath),
      }));

    const nodeIdSet = new Set(graphNodes.map((n) => n.id));
    const graphEdges: ImpactGraphEdge[] = (graph?.edges ?? [])
      .filter((e) => nodeIdSet.has(e.source) && nodeIdSet.has(e.target))
      .slice(0, 80)
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        relationship: "imports" as const,
      }));

    return { modules, graphNodes, graphEdges };
  }

  public async getByInvestigationId(investigationId: string): Promise<ImpactAnalysis> {
    const investigation = await prisma.bugInvestigation.findUnique({
      where: { id: investigationId },
      include: { affectedModules: true },
    });

    if (!investigation) {
      throw new NotFoundError(`Investigation "${investigationId}" not found`);
    }

    const modules: AffectedModule[] = investigation.affectedModules.map((m) => ({
      id: m.id,
      name: m.name,
      filePath: m.filePath,
      description: m.description,
      whyAffected: m.whyAffected,
      impactLevel: m.impactLevel as ImpactLevel,
      dependencyType: m.dependencyType as "direct" | "indirect",
      relatedDependencies: (m.relatedDependencies as string[]) ?? [],
      relatedFunctions: (m.relatedFunctions as string[]) ?? [],
      evidence: m.evidence,
    }));

    const rootCause = await prisma.rootCauseReport.findUnique({
      where: { investigationId },
      select: { primaryFile: true },
    });

    const graphNodes: ImpactGraphNode[] = modules.slice(0, 40).map((m) => ({
      id: m.filePath,
      label: m.filePath.split("/").pop() ?? m.filePath,
      filePath: m.filePath,
      impactLevel: m.impactLevel,
      isRootCause: m.filePath === rootCause?.primaryFile,
    }));

    return buildImpactAnalysisDto({
      issueId: investigation.issueId,
      repositoryId: investigation.repositoryId,
      modules,
      graphNodes,
      graphEdges: [],
      generatedAt: investigation.completedAt ?? investigation.updatedAt,
    });
  }

  public async getLatestByIssueId(issueId: string): Promise<ImpactAnalysis> {
    const investigation = await prisma.bugInvestigation.findFirst({
      where: { issueId, status: "completed" },
      orderBy: { completedAt: "desc" },
    });

    if (!investigation) {
      throw new NotFoundError(`Completed impact analysis for issue "${issueId}" not found`);
    }

    return this.getByInvestigationId(investigation.id);
  }
}

export const impactService = new ImpactService();
