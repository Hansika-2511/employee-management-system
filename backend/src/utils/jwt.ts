import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { randomUUID } from "crypto";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import type { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type AccessTokenPayload = {
  sub: string;
  email: string;
  role: Role;
  employeeId: string | null;
  jti: string;
};

function parseExpiryToMs(expiresIn: string): number {
  const match = /^(\d+)([smhd])$/.exec(expiresIn.trim());
  if (!match) return 8 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const mult =
    unit === "s" ? 1000 : unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
  return value * mult;
}

export function signAccessToken(
  payload: Omit<AccessTokenPayload, "jti">
): { token: string; jti: string; expiresAt: Date } {
  const jti = randomUUID();
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    jwtid: jti,
  };
  const token = jwt.sign(payload, env.JWT_SECRET, options);
  const expiresAt = new Date(Date.now() + parseExpiryToMs(env.JWT_EXPIRES_IN));
  return { token, jti, expiresAt };
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload & {
      email: string;
      role: Role;
      employeeId?: string | null;
    };

    if (!decoded.sub || !decoded.email || !decoded.role || !decoded.jti) {
      throw AppError.unauthorized("Invalid token payload");
    }

    const denied = await prisma.tokenDenylist.findUnique({
      where: { jti: decoded.jti },
    });
    if (denied) {
      throw AppError.unauthorized("Token has been revoked");
    }

    return {
      sub: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      employeeId: decoded.employeeId ?? null,
      jti: decoded.jti,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.unauthorized("Invalid or expired token");
  }
}

export async function revokeToken(jti: string, expiresAt: Date): Promise<void> {
  await prisma.tokenDenylist.upsert({
    where: { jti },
    create: { jti, expiresAt },
    update: { expiresAt },
  });
}

export async function revokeTokenFromHeader(authHeader: string | undefined): Promise<void> {
  if (!authHeader?.startsWith("Bearer ")) return;
  const token = authHeader.slice(7).trim();
  if (!token) return;

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (decoded.jti) {
      const expMs = decoded.exp ? decoded.exp * 1000 : Date.now() + 3600_000;
      await revokeToken(decoded.jti, new Date(expMs));
    }
  } catch {
    // treat logout as success
  }
}
