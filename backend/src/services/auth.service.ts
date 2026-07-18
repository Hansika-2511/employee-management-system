import { AppError } from "../errors/AppError";
import { userRepository } from "../repositories/user.repository";
import { revokeTokenFromHeader, signAccessToken } from "../utils/jwt";
import { verifyPassword } from "../utils/password";
import type { LoginInput } from "../validators/auth.schema";

export const authService = {
  async login(input: LoginInput) {
    const user = await userRepository.findByEmail(input.email);
    if (!user) throw AppError.unauthorized("Invalid email or password");
    if (user.employee?.deletedAt) throw AppError.unauthorized("Account is deactivated");

    const passwordValid = await verifyPassword(input.password, user.passwordHash);
    if (!passwordValid) throw AppError.unauthorized("Invalid email or password");

    const displayName = user.employee
      ? `${user.employee.firstName} ${user.employee.lastName}`
      : user.email;

    const { token } = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      employeeId: user.employee?.id ?? null,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: displayName,
        employeeId: user.employee?.id ?? null,
        designation: user.employee?.designation ?? null,
        avatarColor: user.employee?.avatarColor ?? null,
        profileImage: user.employee?.profileImage ?? null,
      },
    };
  },

  async logout(authHeader: string | undefined) {
    await revokeTokenFromHeader(authHeader);
    return { loggedOut: true };
  },

  async getCurrentUser(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.unauthorized("User no longer exists");
    if (user.employee?.deletedAt) throw AppError.unauthorized("Account is deactivated");

    const displayName = user.employee
      ? `${user.employee.firstName} ${user.employee.lastName}`
      : user.email;

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      name: displayName,
      employeeId: user.employee?.id ?? null,
      designation: user.employee?.designation ?? null,
      avatarColor: user.employee?.avatarColor ?? null,
      profileImage: user.employee?.profileImage ?? null,
    };
  },
};
