import { prisma } from "@repomate/database";
import type {
  IntegrationHealthStatus,
  SettingsResponse,
  UpdateWorkspaceSettingsInput,
  WorkspaceSettings,
} from "@repomate/shared";
import { env } from "../../config/env";
import { dockerRunnerService } from "../fixes-testing/test-execution/docker-runner.service";
import { githubService } from "../github/github.service";

function mapSettings(row: {
  id: string;
  workspaceName: string;
  defaultBranch: string;
  autoIndexOnConnect: boolean;
  aiProvider: string;
  aiModel: string;
  requireFixApproval: boolean;
  requireTestApproval: boolean;
  sandboxTimeoutSec: number;
  sandboxMemoryMb: number;
  notificationsEnabled: boolean;
  updatedAt: Date;
}): WorkspaceSettings {
  return {
    id: row.id,
    workspaceName: row.workspaceName,
    defaultBranch: row.defaultBranch,
    autoIndexOnConnect: row.autoIndexOnConnect,
    aiProvider: row.aiProvider as WorkspaceSettings["aiProvider"],
    aiModel: row.aiModel,
    requireFixApproval: row.requireFixApproval,
    requireTestApproval: row.requireTestApproval,
    sandboxTimeoutSec: row.sandboxTimeoutSec,
    sandboxMemoryMb: row.sandboxMemoryMb,
    notificationsEnabled: row.notificationsEnabled,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class SettingsService {
  private async ensureDefaultSettings() {
    return prisma.workspaceSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });
  }

  public async checkIntegrations(): Promise<IntegrationHealthStatus> {
    let databaseConnected = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      databaseConnected = true;
    } catch {
      databaseConnected = false;
    }

    return {
      databaseConnected,
      githubConfigured: githubService.isAuthConfigured(),
      geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
      openaiConfigured: Boolean(env.OPENAI_API_KEY?.trim()),
      dockerAvailable: dockerRunnerService.isDockerAvailable(),
      checkedAt: new Date().toISOString(),
    };
  }

  public async getSettings(): Promise<SettingsResponse> {
    const [row, integrations] = await Promise.all([
      this.ensureDefaultSettings(),
      this.checkIntegrations(),
    ]);

    return {
      settings: mapSettings(row),
      integrations,
    };
  }

  public async updateSettings(input: UpdateWorkspaceSettingsInput): Promise<SettingsResponse> {
    await this.ensureDefaultSettings();
    const updated = await prisma.workspaceSettings.update({
      where: { id: "default" },
      data: {
        ...(input.workspaceName !== undefined ? { workspaceName: input.workspaceName } : {}),
        ...(input.defaultBranch !== undefined ? { defaultBranch: input.defaultBranch } : {}),
        ...(input.autoIndexOnConnect !== undefined ? { autoIndexOnConnect: input.autoIndexOnConnect } : {}),
        ...(input.aiProvider !== undefined ? { aiProvider: input.aiProvider } : {}),
        ...(input.aiModel !== undefined ? { aiModel: input.aiModel } : {}),
        ...(input.requireFixApproval !== undefined ? { requireFixApproval: input.requireFixApproval } : {}),
        ...(input.requireTestApproval !== undefined ? { requireTestApproval: input.requireTestApproval } : {}),
        ...(input.sandboxTimeoutSec !== undefined ? { sandboxTimeoutSec: input.sandboxTimeoutSec } : {}),
        ...(input.sandboxMemoryMb !== undefined ? { sandboxMemoryMb: input.sandboxMemoryMb } : {}),
        ...(input.notificationsEnabled !== undefined ? { notificationsEnabled: input.notificationsEnabled } : {}),
      },
    });

    const integrations = await this.checkIntegrations();
    return {
      settings: mapSettings(updated),
      integrations,
    };
  }
}

export const settingsService = new SettingsService();
