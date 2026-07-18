import { api } from "@/lib/api-client";
import type { Department } from "@/types/api";

export async function listDepartments() {
  return api.get<{ departments: Department[] }>("/departments");
}

export async function createDepartment(payload: {
  name: string;
  description?: string | null;
}) {
  return api.post<{ department: Department }>("/departments", payload);
}
