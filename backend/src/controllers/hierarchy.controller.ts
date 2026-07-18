import type { Request, Response } from "express";
import { hierarchyService } from "../services/hierarchy.service";

export const hierarchyController = {
  async getTree(_req: Request, res: Response): Promise<void> {
    const data = await hierarchyService.getTree();
    res.status(200).json({ success: true, data });
  },
};
