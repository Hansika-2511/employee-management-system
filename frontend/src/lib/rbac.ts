export type Role = "SUPER_ADMIN" | "HR_MANAGER" | "EMPLOYEE";

export const PERMISSIONS = {
  "dashboard:view": ["SUPER_ADMIN", "HR_MANAGER", "EMPLOYEE"],
  "employees:list": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:create": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:update_any": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:delete": ["SUPER_ADMIN"],
  "employees:view_salary": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:import": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:assign_manager": ["SUPER_ADMIN", "HR_MANAGER"],
  "employees:assign_role": ["SUPER_ADMIN"],
  "departments:manage": ["SUPER_ADMIN"],
  "organization:view": ["SUPER_ADMIN", "HR_MANAGER", "EMPLOYEE"],
} as const;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(
  role: Role | undefined | null,
  permission: Permission
): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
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

export function roleBadgeClass(role: Role): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "bg-violet-100 text-violet-800 ring-violet-600/20 dark:bg-violet-500/20 dark:text-violet-200";
    case "HR_MANAGER":
      return "bg-sky-100 text-sky-800 ring-sky-600/20 dark:bg-sky-500/20 dark:text-sky-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-600/10 dark:bg-slate-700 dark:text-slate-200";
  }
}

export function assignableRoles(actorRole: Role | undefined): Role[] {
  if (actorRole === "SUPER_ADMIN") return ["SUPER_ADMIN", "HR_MANAGER", "EMPLOYEE"];
  if (actorRole === "HR_MANAGER") return ["HR_MANAGER", "EMPLOYEE"];
  return [];
}
