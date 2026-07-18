import { api } from "@/lib/api-client";
import type { OrgNode } from "@/types/api";

export async function getHierarchy() {
  return api.get<{ roots: OrgNode[]; total: number }>("/organization/tree");
}
