import type { CodeEvidence, SemanticSearchResult } from "@repomate/shared";
import type { IndexedFileSnapshot } from "../utils/evidence-validator";

export interface RetrievedBugContext {
  searchQuery: string;
  semanticMatches: SemanticSearchResult[];
  indexedFiles: Map<string, IndexedFileSnapshot>;
  knownSymbolsByFile: Map<string, Set<string>>;
  relevantFunctions: string[];
  totalRepositoryFiles: number;
}

export interface ParsedIssueSignals {
  keywords: string[];
  mentionedFiles: string[];
  mentionedSymbols: string[];
  symptoms: string[];
}

export interface LlmAnalysisOutput {
  problemSummary: string;
  observedSymptoms: string[];
  technicalObservations: string[];
  relevantFiles: string[];
  relevantFunctions: string[];
  aiHypotheses: Array<{
    id?: string;
    title: string;
    description: string;
    likelihood: "high" | "medium" | "low";
  }>;
  confidenceLevel: number;
  insufficientEvidence: boolean;
}

export interface LlmRootCauseOutput {
  summary: string;
  explanation: string;
  primaryFile: string;
  primaryFunction: string;
  howItOccurs: string;
  triggeringConditions: string[];
  confidenceLevel: number;
  insufficientEvidence: boolean;
  citations: Array<{
    filePath: string;
    functionName?: string;
    startLine: number;
    endLine: number;
    relevanceReason: string;
  }>;
}

export type VerifiedEvidenceList = CodeEvidence[];
