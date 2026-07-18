import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const departmentRepository = {
  list() {
    return prisma.department.findMany({
      include: { _count: { select: { employees: true } } },
      orderBy: { name: "asc" },
    });
  },

  findById(id: string) {
    return prisma.department.findUnique({ where: { id } });
  },

  create(data: Prisma.DepartmentCreateInput) {
    return prisma.department.create({ data });
  },
};
