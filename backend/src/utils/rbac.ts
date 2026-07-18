import type { Role } from "@prisma/client";

export type Permission =
  | "dashboard:view"
  | "employees:list"
  | "employees:view"
  | "employees:view_any"
  | "employees:create"
  | "employees:update_any"
  | "employees:update_self"
  | "employees:delete"
  | "employees:view_salary"
  | "employees:import"
  | "employees:assign_manager"
  | "employees:assign_role"
  | "departments:view"
  | "departments:manage"
  | "organization:view";

const ALL: Role[] = ["SUPER_ADMIN", "HR_MANAGER", "EMPLOYEE"];

export const PERMISSIONS: Record<Permission, Role[]> = {
  "dashboard:view": ALL,
  "employees:list": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:view": ALL,
  "employees:view_any": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:create": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:update_any": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:update_self": ALL,
  "employees:delete": ["SUPER_ADMIN"],
  "employees:view_salary": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:import": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:assign_manager": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:assign_role": ["SUPER_ADMIN"],
  "departments:view": ALL,
  "departments:manage": ["SUPER_ADMIN"],
  "organization:view": ALL,
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return PERMISSIONS[permission].includes(role);
}

export function roleLabel(role: Role): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "HR_MANAGER":
      return "HR Manager";
    case "EMPLOYEE":
      return "Employee";
    default:
      return role;
  }
}

export function canAssignRole(actorRole: Role, targetRole: Role): boolean {
  if (actorRole === "SUPER_ADMIN") return true;
  if (actorRole === "HR_MANAGER") {
    return targetRole === "HR_MANAGER" || targetRole === "EMPLOYEE";
  }
  return false;
}
