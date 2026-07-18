import type { Prisma, Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

const employeeSelect = {
  id: true,
  firstName: true,
  lastName: true,
  designation: true,
  avatarColor: true,
  profileImage: true,
  deletedAt: true,
} as const;

export const userRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: { employee: { select: employeeSelect } },
    });
  },

  findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: { employee: { select: employeeSelect } },
    });
  },

  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  },

  updateRole(id: string, role: Role) {
    return prisma.user.update({ where: { id }, data: { role } });
  },
};
