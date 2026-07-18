import type { Role } from "@/lib/rbac";

export type ApiErrorBody = {
  success: false;
  error: { code: string; message: string; details?: unknown };
};

export type ApiSuccessBody<T> = { success: true; data: T };

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  name: string;
  employeeId: string | null;
  designation: string | null;
  avatarColor: string | null;
  profileImage: string | null;
};

export type LoginResponse = { token: string; user: AuthUser };

export type Department = {
  id: string;
  name: string;
  description: string | null;
  _count?: { employees: number };
};

export type Employee = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  designation: string;
  status: "ACTIVE" | "INACTIVE";
  joiningDate: string;
  salary?: number | null;
  profileImage?: string | null;
  avatarColor: string | null;
  departmentId?: string | null;
  managerId?: string | null;
  role?: Role | null;
  department?: { id: string; name: string } | null;
  manager?: {
    id: string;
    firstName: string;
    lastName: string;
    designation?: string;
    employeeCode?: string;
    avatarColor?: string | null;
    profileImage?: string | null;
  } | null;
  directReports?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    designation: string;
    avatarColor: string | null;
    profileImage?: string | null;
    status: string;
    employeeCode?: string;
  }>;
  user?: { id: string; role: Role; email: string } | null;
};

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

export type DashboardData = {
  stats: {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    departments: number;
    headcountPayroll: number | null;
  };
  charts: {
    byDepartment: Array<{ id: string; name: string; count: number }>;
    byRole: Array<{ role: string; label: string; count: number }>;
    byStatus: Array<{ status: string; count: number }>;
  };
  recentHires: Array<{
    id: string;
    firstName: string;
    lastName: string;
    designation: string;
    joiningDate: string;
    avatarColor: string | null;
    profileImage: string | null;
    department: { name: string } | null;
  }>;
};

export type Pagination = {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
