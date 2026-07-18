import type { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { dashboardService } from "../services/dashboard.service";

export const dashboardController = {
  async getOverview(req: Request, res: Response): Promise<void> {
    if (!req.user) throw AppError.unauthorized();
    const data = await dashboardService.getOverview(req.user.role);
    res.status(200).json({ success: true, data });
  },
};
