import type { Request, Response } from "express";
import { updateWorkspaceSettingsSchema } from "@repomate/shared";
import { settingsService } from "./settings.service";

export class SettingsController {
  public async getSettings(_req: Request, res: Response): Promise<void> {
    const result = await settingsService.getSettings();
    res.json(result);
  }

  public async updateSettings(req: Request, res: Response): Promise<void> {
    const input = updateWorkspaceSettingsSchema.parse(req.body ?? {});
    const result = await settingsService.updateSettings(input);
    res.json(result);
  }

  public async testConnections(_req: Request, res: Response): Promise<void> {
    const integrations = await settingsService.checkIntegrations();
    res.json(integrations);
  }
}

export const settingsController = new SettingsController();
