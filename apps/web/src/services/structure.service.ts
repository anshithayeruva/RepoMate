import { apiRequest } from "./api";
import type { StructureAnalysis } from "@/types";

export async function getStructureAnalysis(repoId: string): Promise<StructureAnalysis> {
  return apiRequest<StructureAnalysis>(`/repositories/${encodeURIComponent(repoId)}/structure`);
}
