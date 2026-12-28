import { z } from "zod";

export const connectRepositorySchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Repository URL is required")
    .refine(
      (val) =>
        /^https?:\/\/(github\.com|gitlab\.com)\/[^/\s]+\/[^/\s]+/i.test(val) ||
        /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(val) ||
        val.startsWith("/") ||
        /^[a-zA-Z]:\\/.test(val),
      "Provide a valid GitHub/GitLab repository URL or owner/repo slug"
    ),
  branch: z.string().trim().min(1).max(120).optional(),
  provider: z.enum(["github", "gitlab", "local"]).default("github"),
  visibility: z.enum(["private", "public"]).optional(),
  accessToken: z.string().trim().min(1).optional(),
});

export const triggerReindexSchema = z.object({
  branch: z.string().trim().min(1).max(120).optional(),
  trigger: z.enum(["manual", "webhook", "scheduled"]).default("manual"),
});

export const symbolKindSchema = z.enum([
  "class",
  "function",
  "interface",
  "type",
  "hook",
  "component",
  "service",
  "constant",
]);

export const semanticSearchSchema = z.object({
  query: z.string().trim().min(1, "Search query is required").max(500),
  filters: z
    .object({
      languages: z.array(z.string()).optional(),
      directories: z.array(z.string()).optional(),
      symbolKinds: z.array(symbolKindSchema).optional(),
      minScore: z.number().min(0).max(1).optional(),
      limit: z.number().int().min(1).max(50).optional(),
    })
    .optional(),
});

export const githubMetadataQuerySchema = z.object({
  url: z.string().trim().min(1, "Repository URL or owner/repo is required"),
  branch: z.string().trim().optional(),
});
