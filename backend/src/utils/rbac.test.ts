import { describe, expect, it } from "vitest";
import { canAssignRole, hasPermission, roleLabel } from "./rbac";

describe("RBAC", () => {
  it("labels roles for UI", () => {
    expect(roleLabel("SUPER_ADMIN")).toBe("Super Admin");
    expect(roleLabel("HR_MANAGER")).toBe("HR Manager");
    expect(roleLabel("EMPLOYEE")).toBe("Employee");
  });

  it("super admin has delete permission", () => {
    expect(hasPermission("SUPER_ADMIN", "employees:delete")).toBe(true);
    expect(hasPermission("HR_MANAGER", "employees:delete")).toBe(false);
  });

  it("hr cannot assign super admin", () => {
    expect(canAssignRole("HR_MANAGER", "EMPLOYEE")).toBe(true);
    expect(canAssignRole("HR_MANAGER", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
  });

  it("employee cannot list all staff", () => {
    expect(hasPermission("EMPLOYEE", "employees:list")).toBe(false);
  });
});
