import type { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { employeeService } from "../services/employee.service";
import { importService } from "../services/import.service";
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from "../validators/employee.schema";

function requireUser(req: Request) {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}

export const employeeController = {
  async list(req: Request, res: Response): Promise<void> {
    const actor = requireUser(req);
    const result = await employeeService.list(
      req.query as unknown as ListEmployeesQuery,
      actor
    );
    res.status(200).json({
      success: true,
      data: { employees: result.items, pagination: result.pagination },
    });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const employee = await employeeService.getById(req.params.id, requireUser(req));
    res.status(200).json({ success: true, data: { employee } });
  },

  async create(req: Request, res: Response): Promise<void> {
    const employee = await employeeService.create(
      req.body as CreateEmployeeInput,
      requireUser(req)
    );
    res.status(201).json({ success: true, data: { employee } });
  },

  async update(req: Request, res: Response): Promise<void> {
    const employee = await employeeService.update(
      req.params.id,
      req.body as UpdateEmployeeInput,
      requireUser(req)
    );
    res.status(200).json({ success: true, data: { employee } });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const result = await employeeService.remove(req.params.id, requireUser(req));
    res.status(200).json({ success: true, data: result });
  },

  async getReportees(req: Request, res: Response): Promise<void> {
    const reportees = await employeeService.getReportees(
      req.params.id,
      requireUser(req)
    );
    res.status(200).json({ success: true, data: { reportees } });
  },

  async assignManager(req: Request, res: Response): Promise<void> {
    const managerId = (req.body as { managerId: string | null }).managerId;
    const employee = await employeeService.assignManager(
      req.params.id,
      managerId,
      requireUser(req)
    );
    res.status(200).json({ success: true, data: { employee } });
  },

  async importCsv(req: Request, res: Response): Promise<void> {
    const csv =
      typeof req.body === "string"
        ? req.body
        : (req.body as { csv?: string }).csv;
    if (!csv || typeof csv !== "string") {
      throw AppError.validation("Request body must include CSV text (field: csv)");
    }
    const result = await importService.importCsv(csv, requireUser(req));
    res.status(200).json({ success: true, data: result });
  },
};
