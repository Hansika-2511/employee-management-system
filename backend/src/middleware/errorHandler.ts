import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../errors/AppError";
import { env, isProduction } from "../config/env";

type ErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    stack?: string;
  };
};

function mapPrismaError(error: unknown): AppError | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const fields = Array.isArray(error.meta?.target)
        ? (error.meta?.target as string[]).join(", ")
        : "field";
      return AppError.conflict(`A record with this ${fields} already exists`);
    }
    if (error.code === "P2025") return AppError.notFound("Record");
    if (error.code === "P2003") return AppError.badRequest("Related record does not exist");
  }
  if (error instanceof Prisma.PrismaClientValidationError) {
    return AppError.badRequest("Invalid data for database operation");
  }
  return null;
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(AppError.notFound("Route"));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const prismaMapped = mapPrismaError(err);
  const appError =
    prismaMapped ??
    (err instanceof AppError
      ? err
      : AppError.internal(err instanceof Error ? err.message : "Unexpected error"));

  if (!appError.isOperational || appError.statusCode >= 500) {
    console.error("[error]", err);
  }

  const body: ErrorBody = {
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      details: appError.details,
    },
  };

  if (!isProduction() && err instanceof Error && env.NODE_ENV !== "test") {
    body.error.stack = err.stack;
  }

  res.status(appError.statusCode).json(body);
}
