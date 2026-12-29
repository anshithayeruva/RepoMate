import { apiRequest } from "./api";
import type {
  IntegrationHealthStatus,
  SettingsResponse,
  UpdateWorkspaceSettingsInput,
} from "@/types";

export async function getWorkspaceSettings(): Promise<SettingsResponse> {
  return apiRequest<SettingsResponse>("/settings");
}

export async function updateWorkspaceSettings(
  input: UpdateWorkspaceSettingsInput
): Promise<SettingsResponse> {
  return apiRequest<SettingsResponse>("/settings", {
    method: "PATCH",
    body: input,
  });
}

export async function testWorkspaceConnections(): Promise<IntegrationHealthStatus> {
  return apiRequest<IntegrationHealthStatus>("/settings/test-connections", {
    method: "POST",
  });
}
