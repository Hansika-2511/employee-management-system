import type { Role } from "@prisma/client";
import { AppError } from "../errors/AppError";
import { employeeService } from "./employee.service";
import type { AuthUser } from "../types/auth";
import type { CreateEmployeeInput } from "../validators/employee.schema";
import { hasPermission } from "../utils/rbac";
import { parseCsv } from "../utils/csv";

export { parseCsv };

function mapRowToCreateInput(row: Record<string, string>): CreateEmployeeInput {
  const firstName = row.firstname || row.first_name || row["first name"] || "";
  const lastName = row.lastname || row.last_name || row["last name"] || "";
  const email = row.email || "";
  const designation = row.designation || row.jobtitle || row.title || "";
  const joiningDate = row.joiningdate || row.joining_date || row.hiredate || "";

  if (!firstName || !lastName || !email || !designation || !joiningDate) {
    throw AppError.validation(
      "Each row requires firstName, lastName, email, designation, joiningDate",
      row
    );
  }

  const roleRaw = (row.role || "EMPLOYEE").toUpperCase().replace(/\s+/g, "_");
  const role = (
    ["SUPER_ADMIN", "HR_MANAGER", "EMPLOYEE"].includes(roleRaw) ? roleRaw : "EMPLOYEE"
  ) as Role;

  const statusRaw = (row.status || "ACTIVE").toUpperCase();
  const status = statusRaw === "INACTIVE" ? "INACTIVE" : "ACTIVE";
  const salary =
    row.salary !== undefined && row.salary !== "" ? Number(row.salary) : null;

  if (salary !== null && (Number.isNaN(salary) || salary < 0)) {
    throw AppError.validation("Invalid salary value", row);
  }

  return {
    employeeCode: row.employeecode || row.employee_id || row.employeeid || undefined,
    firstName,
    lastName,
    email,
    phone: row.phone || null,
    designation,
    joiningDate,
    salary,
    status,
    role,
    departmentId: row.departmentid || null,
    managerId: row.managerid || null,
    profileImage: row.profileimage || null,
  };
}

export const importService = {
  async importCsv(content: string, actor: AuthUser) {
    if (!hasPermission(actor.role, "employees:import")) throw AppError.forbidden();

    const rows = parseCsv(content);
    const created: unknown[] = [];
    const errors: Array<{ row: number; message: string }> = [];

    for (let i = 0; i < rows.length; i += 1) {
      try {
        const input = mapRowToCreateInput(rows[i]);
        created.push(await employeeService.create(input, actor));
      } catch (error) {
        errors.push({
          row: i + 2,
          message: error instanceof Error ? error.message : "Failed to import row",
        });
      }
    }

    return {
      imported: created.length,
      failed: errors.length,
      errors,
      employees: created,
    };
  },
};
