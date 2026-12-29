import type { Request, Response } from "express";
import { dashboardService } from "./dashboard.service";

export class DashboardController {
  public async getOverview(_req: Request, res: Response): Promise<void> {
    const overview = await dashboardService.getOverview();
    res.json(overview);
  }

  public async getStats(_req: Request, res: Response): Promise<void> {
    const stats = await dashboardService.getStats();
    res.json(stats);
  }
}

export const dashboardController = new DashboardController();
