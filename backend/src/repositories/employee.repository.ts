import type { EmploymentStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { ListEmployeesQuery } from "../validators/employee.schema";

const listInclude = {
  department: { select: { id: true, name: true } },
  manager: {
    select: { id: true, firstName: true, lastName: true, employeeCode: true },
  },
  user: { select: { id: true, role: true, email: true } },
} satisfies Prisma.EmployeeInclude;

const detailInclude = {
  department: true,
  manager: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      designation: true,
      avatarColor: true,
      profileImage: true,
      employeeCode: true,
    },
  },
  directReports: {
    where: { deletedAt: null },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      designation: true,
      avatarColor: true,
      profileImage: true,
      status: true,
      employeeCode: true,
    },
    orderBy: { lastName: "asc" as const },
  },
  user: { select: { id: true, role: true, email: true } },
} satisfies Prisma.EmployeeInclude;

function buildWhere(query: ListEmployeesQuery): Prisma.EmployeeWhereInput {
  const filters: Prisma.EmployeeWhereInput[] = [];
  if (!query.includeDeleted) filters.push({ deletedAt: null });
  if (query.q) {
    filters.push({
      OR: [
        { firstName: { contains: query.q, mode: "insensitive" } },
        { lastName: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
        { employeeCode: { contains: query.q, mode: "insensitive" } },
      ],
    });
  }
  if (query.departmentId) filters.push({ departmentId: query.departmentId });
  if (query.status) filters.push({ status: query.status as EmploymentStatus });
  if (query.role) filters.push({ user: { role: query.role as Role } });
  return filters.length > 0 ? { AND: filters } : {};
}

function buildOrderBy(
  sortBy: ListEmployeesQuery["sortBy"],
  sortOrder: ListEmployeesQuery["sortOrder"]
): Prisma.EmployeeOrderByWithRelationInput[] {
  const order = sortOrder === "desc" ? "desc" : "asc";
  if (sortBy === "joiningDate") return [{ joiningDate: order }, { lastName: "asc" }];
  if (sortBy === "employeeCode") return [{ employeeCode: order }];
  return [{ lastName: order }, { firstName: order }];
}

export const employeeRepository = {
  async list(query: ListEmployeesQuery) {
    const where = buildWhere(query);
    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        include: listInclude,
        orderBy: buildOrderBy(query.sortBy, query.sortOrder),
        skip,
        take: query.pageSize,
      }),
      prisma.employee.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  },

  findById(id: string, includeDeleted = false) {
    return prisma.employee.findFirst({
      where: includeDeleted ? { id } : { id, deletedAt: null },
      include: detailInclude,
    });
  },

  findBasicById(id: string) {
    return prisma.employee.findFirst({ where: { id, deletedAt: null } });
  },

  findManagerLinks() {
    return prisma.employee.findMany({
      where: { deletedAt: null },
      select: { id: true, managerId: true },
    });
  },

  countDirectReports(managerId: string) {
    return prisma.employee.count({ where: { managerId, deletedAt: null } });
  },

  findReportees(managerId: string) {
    return prisma.employee.findMany({
      where: { managerId, deletedAt: null },
      include: listInclude,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    });
  },

  countAll(includeDeleted = false) {
    return prisma.employee.count({
      where: includeDeleted ? {} : { deletedAt: null },
    });
  },

  create(data: Prisma.EmployeeCreateInput) {
    return prisma.employee.create({ data, include: listInclude });
  },

  update(id: string, data: Prisma.EmployeeUpdateInput) {
    return prisma.employee.update({ where: { id }, data, include: detailInclude });
  },

  softDelete(id: string) {
    return prisma.employee.update({
      where: { id },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    });
  },

  findForHierarchy() {
    return prisma.employee.findMany({
      where: { deletedAt: null, status: "ACTIVE" },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        designation: true,
        email: true,
        status: true,
        avatarColor: true,
        profileImage: true,
        managerId: true,
        department: { select: { id: true, name: true } },
        user: { select: { role: true } },
      },
      orderBy: { lastName: "asc" },
    });
  },

  async dashboardStats() {
    const base = { deletedAt: null as null };
    const [
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      departmentCount,
      byDepartment,
      byRole,
      byStatus,
      recentHires,
      payrollAgg,
    ] = await Promise.all([
      prisma.employee.count({ where: base }),
      prisma.employee.count({ where: { ...base, status: "ACTIVE" } }),
      prisma.employee.count({ where: { ...base, status: "INACTIVE" } }),
      prisma.department.count(),
      prisma.department.findMany({
        select: {
          id: true,
          name: true,
          _count: { select: { employees: { where: { deletedAt: null } } } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.user.groupBy({ by: ["role"], _count: { role: true } }),
      prisma.employee.groupBy({ by: ["status"], where: base, _count: { status: true } }),
      prisma.employee.findMany({
        where: base,
        take: 5,
        orderBy: { joiningDate: "desc" },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          designation: true,
          joiningDate: true,
          avatarColor: true,
          profileImage: true,
          department: { select: { name: true } },
        },
      }),
      prisma.employee.aggregate({
        where: { ...base, status: "ACTIVE" },
        _sum: { salary: true },
      }),
    ]);

    return {
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      departmentCount,
      byDepartment,
      byRole,
      byStatus,
      recentHires,
      headcountPayroll: payrollAgg._sum.salary ?? 0,
    };
  },
};
