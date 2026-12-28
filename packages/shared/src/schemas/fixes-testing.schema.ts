import { z } from "zod";

export const generateFixBodySchema = z.object({
  issueId: z.string().trim().min(1).optional(),
  repositoryId: z.string().trim().min(1).optional(),
  investigationId: z.string().trim().min(1).optional(),
});

export const fixApprovalBodySchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  comment: z.string().trim().max(1000).optional(),
  reviewedBy: z.string().trim().max(120).optional(),
});

export const generateTestsBodySchema = z.object({
  fixId: z.string().trim().min(1).optional(),
  issueId: z.string().trim().min(1).optional(),
  repositoryId: z.string().trim().min(1).optional(),
});

export const executeTestsBodySchema = z.object({
  repositoryId: z.string().trim().min(1).optional(),
  fixId: z.string().trim().min(1).optional(),
  suiteId: z.string().trim().min(1).optional(),
  failedOnly: z.boolean().optional().default(false),
});

export const aiProposedFixOutputSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  explanation: z.string().min(1),
  potentialRisks: z.array(z.string()).default([]),
  confidenceLevel: z.number().min(0).max(100),
  files: z
    .array(
      z.object({
        filePath: z.string().min(1),
        changeType: z.enum(["modified", "added", "deleted"]).default("modified"),
        summary: z.string().min(1),
        aiExplanation: z.string().min(1),
        proposedCode: z.string().min(1),
      })
    )
    .min(1),
});

export const aiGeneratedTestsOutputSchema = z.object({
  framework: z.string().min(1).default("vitest"),
  tests: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().min(1),
        category: z.enum(["unit", "regression", "edge_case"]).default("unit"),
        targetFile: z.string().min(1),
        filePath: z.string().min(1),
        expectedBehavior: z.string().min(1),
        code: z.string().min(1),
      })
    )
    .min(1),
});
