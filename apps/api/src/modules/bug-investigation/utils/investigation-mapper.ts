import type {
  AffectedModule,
  BugAnalysisReport,
  CodeEvidence,
  EvidenceVerificationStatus,
  ImpactAnalysis,
  ImpactGraphEdge,
  ImpactGraphNode,
  InvestigationStage,
  InvestigationStageId,
  InvestigationStageStatus,
  IssueInvestigation,
  RootCauseReport,
  TimelineEvent,
} from "@repomate/shared";

export function mapDbInvestigationToDto(row: {
  id: string;
  issueId: string;
  repositoryId: string;
  status: string;
  progress: number;
  currentStage: string;
  timeline: unknown;
  errorMessage: string | null;
  startedAt: Date;
  completedAt: Date | null;
  stages: Array<{
    stageKey: string;
    name: string;
    description: string;
    status: string;
    startedAt: Date | null;
    completedAt: Date | null;
    message: string | null;
  }>;
  analysisReport?: {
    issueId: string;
    repositoryId: string;
    problemSummary: string;
    observedSymptoms: unknown;
    technicalObservations: unknown;
    relevantFiles: unknown;
    relevantFunctions: unknown;
    codeEvidence: unknown;
    aiHypotheses: unknown;
    confidenceLevel: number;
    insufficientEvidence: boolean;
    generatedAt: Date;
  } | null;
}): IssueInvestigation {
  const report: BugAnalysisReport | undefined = row.analysisReport
    ? {
        issueId: row.analysisReport.issueId,
        repositoryId: row.analysisReport.repositoryId,
        problemSummary: row.analysisReport.problemSummary,
        observedSymptoms: (row.analysisReport.observedSymptoms as string[]) ?? [],
        technicalObservations: (row.analysisReport.technicalObservations as string[]) ?? [],
        relevantFiles: (row.analysisReport.relevantFiles as string[]) ?? [],
        relevantFunctions: (row.analysisReport.relevantFunctions as string[]) ?? [],
        codeEvidence: (row.analysisReport.codeEvidence as CodeEvidence[]) ?? [],
        aiHypotheses:
          (row.analysisReport.aiHypotheses as BugAnalysisReport["aiHypotheses"]) ?? [],
        confidenceLevel: row.analysisReport.confidenceLevel,
        insufficientEvidence: row.analysisReport.insufficientEvidence,
        generatedAt: row.analysisReport.generatedAt.toISOString(),
      }
    : undefined;

  const stages: InvestigationStage[] = row.stages.map((s) => ({
    id: s.stageKey as InvestigationStageId,
    name: s.name,
    description: s.description,
    status: s.status as InvestigationStageStatus,
    startedAt: s.startedAt ? s.startedAt.toISOString() : undefined,
    completedAt: s.completedAt ? s.completedAt.toISOString() : undefined,
    message: s.message ?? undefined,
  }));

  return {
    id: row.id,
    issueId: row.issueId,
    repositoryId: row.repositoryId,
    status: row.status as IssueInvestigation["status"],
    progress: row.progress,
    currentStage: row.currentStage as InvestigationStageId,
    stages,
    timeline: Array.isArray(row.timeline) ? (row.timeline as TimelineEvent[]) : [],
    report,
    errorMessage: row.errorMessage ?? undefined,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : undefined,
  };
}

export function mapDbRootCauseToDto(row: {
  id: string;
  issueId: string;
  repositoryId: string;
  summary: string;
  explanation: string;
  primaryFile: string;
  primaryFunction: string;
  howItOccurs: string;
  triggeringConditions: unknown;
  confidenceLevel: number;
  evidenceVerificationStatus: string;
  insufficientEvidence: boolean;
  evidence: unknown;
  flow: unknown;
  generatedAt: Date;
}): RootCauseReport {
  return {
    id: row.id,
    issueId: row.issueId,
    repositoryId: row.repositoryId,
    summary: row.summary,
    explanation: row.explanation,
    primaryFile: row.primaryFile,
    primaryFunction: row.primaryFunction,
    howItOccurs: row.howItOccurs,
    triggeringConditions: (row.triggeringConditions as string[]) ?? [],
    confidenceLevel: row.confidenceLevel,
    evidenceVerificationStatus: row.evidenceVerificationStatus as EvidenceVerificationStatus,
    insufficientEvidence: row.insufficientEvidence,
    evidence: (row.evidence as CodeEvidence[]) ?? [],
    flow: (row.flow as RootCauseReport["flow"]) ?? {
      reportedIssue: "",
      symptoms: [],
      relevantCode: "",
      rootCause: "",
    },
    generatedAt: row.generatedAt.toISOString(),
  };
}

export function buildImpactAnalysisDto(params: {
  issueId: string;
  repositoryId: string;
  modules: AffectedModule[];
  graphNodes: ImpactGraphNode[];
  graphEdges: ImpactGraphEdge[];
  generatedAt: Date;
}): ImpactAnalysis {
  const directCount = params.modules.filter((m) => m.dependencyType === "direct").length;
  const indirectCount = params.modules.filter((m) => m.dependencyType === "indirect").length;
  const uniqueFiles = new Set(params.modules.map((m) => m.filePath));

  return {
    issueId: params.issueId,
    repositoryId: params.repositoryId,
    totalAffectedFiles: uniqueFiles.size,
    totalAffectedModules: params.modules.length,
    directDependenciesCount: directCount,
    indirectDependenciesCount: indirectCount,
    modules: params.modules,
    graphNodes: params.graphNodes,
    graphEdges: params.graphEdges,
    generatedAt: params.generatedAt.toISOString(),
  };
}
