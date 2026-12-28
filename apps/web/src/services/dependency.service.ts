import { apiRequest } from "./api";
import type { DependencyGraph } from "@/types";

export async function getDependencyGraph(repoId: string): Promise<DependencyGraph> {
  return apiRequest<DependencyGraph>(`/repositories/${encodeURIComponent(repoId)}/dependencies`);
}
