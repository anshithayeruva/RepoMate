import { z } from "zod";

export const updateWorkspaceSettingsSchema = z.object({
  workspaceName: z.string().trim().min(1).max(100).optional(),
  defaultBranch: z.string().trim().min(1).max(80).optional(),
  autoIndexOnConnect: z.boolean().optional(),
  aiProvider: z.enum(["auto", "gemini", "openai"]).optional(),
  aiModel: z.string().trim().min(1).max(80).optional(),
  requireFixApproval: z.boolean().optional(),
  requireTestApproval: z.boolean().optional(),
  sandboxTimeoutSec: z.coerce.number().int().min(10).max(300).optional(),
  sandboxMemoryMb: z.coerce.number().int().min(128).max(2048).optional(),
  notificationsEnabled: z.boolean().optional(),
});
