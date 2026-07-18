import type { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../errors/AppError";
import { departmentRepository } from "../repositories/department.repository";
import { employeeRepository } from "../repositories/employee.repository";
import { assertNoCircularReporting } from "../utils/hierarchy";
import { hashPassword } from "../utils/password";
import { canAssignRole, hasPermission } from "../utils/rbac";
import { pickAvatarColor, stripSalaryIfNeeded, stripSalaryList } from "../utils/sanitize";
import type { AuthUser } from "../types/auth";
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  SelfUpdateInput,
  UpdateEmployeeInput,
} from "../validators/employee.schema";

function parseDate(value: string, field = "joiningDate"): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw AppError.validation(`${field} must be a valid date`);
  }
  return date;
}

async function assertDepartmentExists(departmentId: string | null | undefined) {
  if (!departmentId) return;
  const department = await departmentRepository.findById(departmentId);
  if (!department) throw AppError.badRequest("Selected department does not exist");
}

async function assertManagerExists(managerId: string | null | undefined) {
  if (!managerId) return;
  const manager = await employeeRepository.findBasicById(managerId);
  if (!manager) throw AppError.badRequest("Selected reporting manager does not exist");
}

function shapeEmployee<T extends Record<string, unknown>>(employee: T) {
  const user = employee.user as { role?: Role } | null | undefined;
  return { ...employee, role: user?.role ?? null };
}

export const employeeService = {
  async list(query: ListEmployeesQuery, actor: AuthUser) {
    if (!hasPermission(actor.role, "employees:list")) {
      throw AppError.forbidden("Employees cannot list all staff");
    }
    const result = await employeeRepository.list(query);
    const canViewSalary = hasPermission(actor.role, "employees:view_salary");
    const items = stripSalaryList(
      result.items.map((e) => shapeEmployee(e as never)),
      canViewSalary
    );
    return {
      ...result,
      items,
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: Math.ceil(result.total / result.pageSize) || 1,
      },
    };
  },

  async getById(id: string, actor: AuthUser) {
    const employee = await employeeRepository.findById(id);
    if (!employee) throw AppError.notFound("Employee");

    const canViewAny = hasPermission(actor.role, "employees:view_any");
    const isSelf = actor.employeeId === id;
    if (!canViewAny && !isSelf) {
      throw AppError.forbidden("You can only view your own profile");
    }

    const canViewSalary =
      hasPermission(actor.role, "employees:view_salary") || isSelf;
    return stripSalaryIfNeeded(shapeEmployee(employee as never), canViewSalary);
  },

  async create(input: CreateEmployeeInput, actor: AuthUser) {
    if (!hasPermission(actor.role, "employees:create")) throw AppError.forbidden();

    const role = input.role ?? "EMPLOYEE";
    if (!canAssignRole(actor.role, role)) {
      throw AppError.forbidden("You cannot assign this role");
    }

    await assertDepartmentExists(input.departmentId);
    await assertManagerExists(input.managerId);

    if (input.managerId) {
      const links = await employeeRepository.findManagerLinks();
      assertNoCircularReporting("__new__", input.managerId, [
        ...links,
        { id: "__new__", managerId: null },
      ]);
    }

    const canViewSalary = hasPermission(actor.role, "employees:view_salary");
    let employeeCode = input.employeeCode;
    if (!employeeCode) {
      const count = await employeeRepository.countAll(true);
      employeeCode = `EMP-${String(count + 1).padStart(3, "0")}`;
    }

    const passwordHash = await hashPassword(input.password ?? "password123");

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: input.email, passwordHash, role },
      });

      return tx.employee.create({
        data: {
          employeeCode,
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone ?? null,
          designation: input.designation,
          status: input.status,
          joiningDate: parseDate(input.joiningDate),
          salary: canViewSalary ? (input.salary ?? null) : null,
          profileImage: input.profileImage ?? null,
          avatarColor: pickAvatarColor(input.email),
          departmentId: input.departmentId || null,
          managerId: input.managerId || null,
          userId: user.id,
        },
        include: {
          department: { select: { id: true, name: true } },
          manager: {
            select: { id: true, firstName: true, lastName: true, employeeCode: true },
          },
          user: { select: { id: true, role: true, email: true } },
        },
      });
    });

    return stripSalaryIfNeeded(shapeEmployee(result as never), canViewSalary);
  },

  async update(id: string, input: UpdateEmployeeInput, actor: AuthUser) {
    const existing = await employeeRepository.findById(id);
    if (!existing) throw AppError.notFound("Employee");

    const isSelf = actor.employeeId === id;
    const canUpdateAny = hasPermission(actor.role, "employees:update_any");

    if (!canUpdateAny && !isSelf) {
      throw AppError.forbidden("You can only edit your own profile");
    }

    if (isSelf && !canUpdateAny) {
      return this.updateSelf(id, {
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        profileImage: input.profileImage,
      });
    }

    if (input.role !== undefined && !canAssignRole(actor.role, input.role)) {
      throw AppError.forbidden("You cannot assign this role");
    }

    if (input.managerId !== undefined) {
      if (!hasPermission(actor.role, "employees:assign_manager")) {
        throw AppError.forbidden("You cannot assign reporting managers");
      }
      await assertManagerExists(input.managerId);
      const links = await employeeRepository.findManagerLinks();
      assertNoCircularReporting(id, input.managerId, links);
    }

    if (input.departmentId !== undefined) {
      await assertDepartmentExists(input.departmentId);
    }

    const canViewSalary = hasPermission(actor.role, "employees:view_salary");

    const employee = await prisma.$transaction(async (tx) => {
      if (input.role !== undefined && existing.userId) {
        await tx.user.update({
          where: { id: existing.userId },
          data: { role: input.role },
        });
      }
      if (input.password && existing.userId) {
        await tx.user.update({
          where: { id: existing.userId },
          data: { passwordHash: await hashPassword(input.password) },
        });
      }
      if (input.email && existing.userId && input.email !== existing.email) {
        await tx.user.update({
          where: { id: existing.userId },
          data: { email: input.email },
        });
      }

      return tx.employee.update({
        where: { id },
        data: {
          ...(input.employeeCode !== undefined && { employeeCode: input.employeeCode }),
          ...(input.firstName !== undefined && { firstName: input.firstName }),
          ...(input.lastName !== undefined && { lastName: input.lastName }),
          ...(input.email !== undefined && { email: input.email }),
          ...(input.phone !== undefined && { phone: input.phone }),
          ...(input.designation !== undefined && { designation: input.designation }),
          ...(input.status !== undefined && { status: input.status }),
          ...(input.joiningDate !== undefined && {
            joiningDate: parseDate(input.joiningDate),
          }),
          ...(input.salary !== undefined && canViewSalary && { salary: input.salary }),
          ...(input.profileImage !== undefined && { profileImage: input.profileImage }),
          ...(input.departmentId !== undefined && {
            departmentId: input.departmentId || null,
          }),
          ...(input.managerId !== undefined && {
            managerId: input.managerId || null,
          }),
        },
        include: {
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
            orderBy: { lastName: "asc" },
          },
          user: { select: { id: true, role: true, email: true } },
        },
      });
    });

    return stripSalaryIfNeeded(shapeEmployee(employee as never), canViewSalary);
  },

  async updateSelf(id: string, input: SelfUpdateInput) {
    const employee = await employeeRepository.update(id, {
      ...(input.firstName !== undefined && { firstName: input.firstName }),
      ...(input.lastName !== undefined && { lastName: input.lastName }),
      ...(input.phone !== undefined && { phone: input.phone }),
      ...(input.profileImage !== undefined && { profileImage: input.profileImage }),
    });
    return stripSalaryIfNeeded(shapeEmployee(employee as never), true);
  },

  async remove(id: string, actor: AuthUser) {
    if (!hasPermission(actor.role, "employees:delete")) {
      throw AppError.forbidden("Only Super Admin can delete employees");
    }
    const existing = await employeeRepository.findBasicById(id);
    if (!existing) throw AppError.notFound("Employee");
    if (actor.employeeId === id) {
      throw AppError.badRequest("You cannot delete your own account");
    }
    await employeeRepository.softDelete(id);
    return { deleted: true, soft: true };
  },

  async getReportees(id: string, actor: AuthUser) {
    const employee = await employeeRepository.findBasicById(id);
    if (!employee) throw AppError.notFound("Employee");

    const canViewAny = hasPermission(actor.role, "employees:view_any");
    const isSelf = actor.employeeId === id;
    if (!canViewAny && !isSelf) throw AppError.forbidden();

    const reportees = await employeeRepository.findReportees(id);
    const canViewSalary = hasPermission(actor.role, "employees:view_salary");
    return stripSalaryList(
      reportees.map((e) => shapeEmployee(e as never)),
      canViewSalary
    );
  },

  async assignManager(id: string, managerId: string | null, actor: AuthUser) {
    if (!hasPermission(actor.role, "employees:assign_manager")) {
      throw AppError.forbidden();
    }
    const existing = await employeeRepository.findBasicById(id);
    if (!existing) throw AppError.notFound("Employee");

    await assertManagerExists(managerId);
    const links = await employeeRepository.findManagerLinks();
    assertNoCircularReporting(id, managerId, links);

    const employee = await employeeRepository.update(id, {
      manager: managerId ? { connect: { id: managerId } } : { disconnect: true },
    });
    const canViewSalary = hasPermission(actor.role, "employees:view_salary");
    return stripSalaryIfNeeded(shapeEmployee(employee as never), canViewSalary);
  },
};
