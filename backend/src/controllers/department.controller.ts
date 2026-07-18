import type { Request, Response } from "express";
import { departmentService } from "../services/department.service";
import type { CreateDepartmentInput } from "../validators/department.schema";

export const departmentController = {
  async list(_req: Request, res: Response): Promise<void> {
    const departments = await departmentService.list();
    res.status(200).json({ success: true, data: { departments } });
  },

  async create(req: Request, res: Response): Promise<void> {
    const department = await departmentService.create(req.body as CreateDepartmentInput);
    res.status(201).json({ success: true, data: { department } });
  },
};
