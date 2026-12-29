export type AiProviderPreference = "auto" | "gemini" | "openai";

export interface WorkspaceSettings {
  id: string;
  workspaceName: string;
  defaultBranch: string;
  autoIndexOnConnect: boolean;
  aiProvider: AiProviderPreference;
  aiModel: string;
  requireFixApproval: boolean;
  requireTestApproval: boolean;
  sandboxTimeoutSec: number;
  sandboxMemoryMb: number;
  notificationsEnabled: boolean;
  updatedAt: string;
}

export interface UpdateWorkspaceSettingsInput {
  workspaceName?: string;
  defaultBranch?: string;
  autoIndexOnConnect?: boolean;
  aiProvider?: AiProviderPreference;
  aiModel?: string;
  requireFixApproval?: boolean;
  requireTestApproval?: boolean;
  sandboxTimeoutSec?: number;
  sandboxMemoryMb?: number;
  notificationsEnabled?: boolean;
}

export interface IntegrationHealthStatus {
  databaseConnected: boolean;
  githubConfigured: boolean;
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  dockerAvailable: boolean;
  checkedAt: string;
}

export interface SettingsResponse {
  settings: WorkspaceSettings;
  integrations: IntegrationHealthStatus;
}
