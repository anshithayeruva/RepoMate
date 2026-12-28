import { z } from "zod";

export const createWorkflowBodySchema = z.object({
  repositoryId: z.string().trim().min(1, "repositoryId is required"),
  investigationId: z.string().trim().min(1, "investigationId is required"),
  issueId: z.string().trim().optional(),
  autoApproveForTesting: z.boolean().optional().default(false),
});

export const listWorkflowsQuerySchema = z.object({
  repositoryId: z.string().trim().optional(),
  status: z.enum(["all", "pending", "running", "waiting", "completed", "failed", "cancelled"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const toggleAgentBodySchema = z.object({
  isEnabled: z.boolean(),
});
