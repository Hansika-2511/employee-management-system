import type { Request, Response } from "express";
import { authService } from "../services/auth.service";
import type { LoginInput } from "../validators/auth.schema";
import { AppError } from "../errors/AppError";

export const authController = {
  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body as LoginInput);
    res.status(200).json({ success: true, data: result });
  },

  async logout(req: Request, res: Response): Promise<void> {
    const result = await authService.logout(req.headers.authorization);
    res.status(200).json({ success: true, data: result });
  },

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) throw AppError.unauthorized();
    const user = await authService.getCurrentUser(req.user.id);
    res.status(200).json({ success: true, data: { user } });
  },
};
