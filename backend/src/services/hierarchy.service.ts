import { employeeRepository } from "../repositories/employee.repository";

export type OrgNode = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  designation: string;
  email: string;
  status: string;
  role: string | null;
  avatarColor: string | null;
  profileImage: string | null;
  department: { id: string; name: string } | null;
  children: OrgNode[];
};

export const hierarchyService = {
  async getTree() {
    const employees = await employeeRepository.findForHierarchy();
    const byId = new Map<string, OrgNode>();

    for (const employee of employees) {
      byId.set(employee.id, {
        id: employee.id,
        employeeCode: employee.employeeCode,
        firstName: employee.firstName,
        lastName: employee.lastName,
        designation: employee.designation,
        email: employee.email,
        status: employee.status,
        role: employee.user?.role ?? null,
        avatarColor: employee.avatarColor,
        profileImage: employee.profileImage,
        department: employee.department,
        children: [],
      });
    }

    const roots: OrgNode[] = [];
    for (const employee of employees) {
      const node = byId.get(employee.id);
      if (!node) continue;
      if (employee.managerId && byId.has(employee.managerId)) {
        byId.get(employee.managerId)?.children.push(node);
      } else {
        roots.push(node);
      }
    }

    return { roots, total: employees.length };
  },
};
