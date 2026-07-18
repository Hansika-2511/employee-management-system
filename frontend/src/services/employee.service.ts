import { api } from "@/lib/api-client";
import type { Employee, Pagination } from "@/types/api";

export type EmployeeListParams = {
  q?: string;
  departmentId?: string;
  role?: string;
  status?: string;
  sortBy?: "name" | "joiningDate" | "employeeCode";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type EmployeeWritePayload = {
  employeeCode?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  designation: string;
  status?: string;
  joiningDate: string;
  salary?: number | null;
  departmentId?: string | null;
  managerId?: string | null;
  role?: string;
  profileImage?: string | null;
  password?: string;
};

function toQuery(params: EmployeeListParams): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function listEmployees(params: EmployeeListParams = {}) {
  return api.get<{ employees: Employee[]; pagination: Pagination }>(
    `/employees${toQuery(params)}`
  );
}

export async function getEmployee(id: string) {
  return api.get<{ employee: Employee }>(`/employees/${id}`);
}

export async function createEmployee(payload: EmployeeWritePayload) {
  return api.post<{ employee: Employee }>("/employees", payload);
}

export async function updateEmployee(id: string, payload: Partial<EmployeeWritePayload>) {
  return api.put<{ employee: Employee }>(`/employees/${id}`, payload);
}

export async function deleteEmployee(id: string) {
  return api.delete<{ deleted: boolean; soft: boolean }>(`/employees/${id}`);
}

export async function getReportees(id: string) {
  return api.get<{ reportees: Employee[] }>(`/employees/${id}/reportees`);
}

export async function assignManager(id: string, managerId: string | null) {
  return api.patch<{ employee: Employee }>(`/employees/${id}/manager`, { managerId });
}

export async function importEmployeesCsv(csv: string) {
  return api.post<{
    imported: number;
    failed: number;
    errors: Array<{ row: number; message: string }>;
  }>("/employees/import", { csv });
}
