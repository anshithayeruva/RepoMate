import { z } from "zod";

export const listIssuesQuerySchema = z.object({
  repositoryId: z.string().trim().optional(),
  status: z.enum(["all", "open", "closed", "in_progress", "investigated"]).optional(),
  priority: z.enum(["all", "critical", "high", "medium", "low"]).optional(),
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export const syncIssuesBodySchema = z.object({
  repositoryId: z.string().trim().min(1, "repositoryId is required"),
  state: z.enum(["open", "closed", "all"]).default("all"),
});

export const startInvestigationBodySchema = z.object({
  issueId: z.string().trim().min(1, "issueId is required"),
  repositoryId: z.string().trim().min(1).optional(),
});

export const aiBugAnalysisOutputSchema = z.object({
  problemSummary: z.string().min(1),
  observedSymptoms: z.array(z.string()).default([]),
  technicalObservations: z.array(z.string()).default([]),
  relevantFiles: z.array(z.string()).default([]),
  relevantFunctions: z.array(z.string()).default([]),
  aiHypotheses: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().min(1),
        description: z.string().min(1),
        likelihood: z.enum(["high", "medium", "low"]).default("medium"),
      })
    )
    .default([]),
  confidenceLevel: z.number().min(0).max(100),
  insufficientEvidence: z.boolean().default(false),
});

export const aiRootCauseOutputSchema = z.object({
  summary: z.string().min(1),
  explanation: z.string().min(1),
  primaryFile: z.string().default(""),
  primaryFunction: z.string().default(""),
  howItOccurs: z.string().default(""),
  triggeringConditions: z.array(z.string()).default([]),
  confidenceLevel: z.number().min(0).max(100),
  insufficientEvidence: z.boolean().default(false),
  citations: z
    .array(
      z.object({
        filePath: z.string().min(1),
        functionName: z.string().optional(),
        startLine: z.number().int().min(1),
        endLine: z.number().int().min(1),
        relevanceReason: z.string().min(1),
      })
    )
    .default([]),
});
