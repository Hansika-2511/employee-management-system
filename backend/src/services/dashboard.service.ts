import type { Role } from "@prisma/client";
import { employeeRepository } from "../repositories/employee.repository";
import { hasPermission, roleLabel } from "../utils/rbac";

export const dashboardService = {
  async getOverview(role: Role) {
    const data = await employeeRepository.dashboardStats();
    const canViewSalary = hasPermission(role, "employees:view_salary");

    return {
      stats: {
        totalEmployees: data.totalEmployees,
        activeEmployees: data.activeEmployees,
        inactiveEmployees: data.inactiveEmployees,
        departments: data.departmentCount,
        headcountPayroll: canViewSalary ? data.headcountPayroll : null,
      },
      charts: {
        byDepartment: data.byDepartment.map((d) => ({
          id: d.id,
          name: d.name,
          count: d._count.employees,
        })),
        byRole: data.byRole.map((r) => ({
          role: r.role,
          label: roleLabel(r.role),
          count: r._count.role,
        })),
        byStatus: data.byStatus.map((s) => ({
          status: s.status,
          count: s._count.status,
        })),
      },
      recentHires: data.recentHires,
    };
  },
};
