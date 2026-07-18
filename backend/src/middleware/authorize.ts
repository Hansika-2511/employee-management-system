import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { hasPermission, type Permission } from "../utils/rbac";

export function authorize(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (!req.user) throw AppError.unauthorized();
      if (!hasPermission(req.user.role, permission)) throw AppError.forbidden();
      next();
    } catch (error) {
      next(error);
    }
  };
}
