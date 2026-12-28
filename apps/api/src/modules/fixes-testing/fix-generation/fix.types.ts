import type { FixStatus, ProposedFix } from "@repomate/shared";

export interface LlmProposedFixOutput {
  title: string;
  summary: string;
  explanation: string;
  potentialRisks: string[];
  confidenceLevel: number;
  files: Array<{
    filePath: string;
    changeType: "modified" | "added" | "deleted";
    summary: string;
    aiExplanation: string;
    proposedCode: string;
  }>;
}

export type { FixStatus, ProposedFix };
