import { AppError } from "../errors/AppError";

type ManagerLink = {
  id: string;
  managerId: string | null;
};

export function assertNoCircularReporting(
  employeeId: string,
  managerId: string | null | undefined,
  employees: ManagerLink[]
): void {
  if (!managerId) return;

  if (managerId === employeeId) {
    throw AppError.badRequest("An employee cannot report to themselves");
  }

  const byId = new Map(employees.map((e) => [e.id, e]));
  if (!byId.has(managerId)) {
    throw AppError.badRequest("Selected reporting manager does not exist");
  }

  const visited = new Set<string>();
  let current: string | null = managerId;

  while (current) {
    if (current === employeeId) {
      throw AppError.badRequest(
        "Circular reporting detected: the selected manager reports (directly or indirectly) to this employee"
      );
    }
    if (visited.has(current)) break;
    visited.add(current);
    current = byId.get(current)?.managerId ?? null;
  }
}

export function collectDescendantIds(
  rootId: string,
  employees: ManagerLink[]
): string[] {
  const childrenByManager = new Map<string, string[]>();
  for (const e of employees) {
    if (!e.managerId) continue;
    const list = childrenByManager.get(e.managerId) ?? [];
    list.push(e.id);
    childrenByManager.set(e.managerId, list);
  }

  const result: string[] = [];
  const stack = [...(childrenByManager.get(rootId) ?? [])];
  while (stack.length > 0) {
    const id = stack.pop()!;
    result.push(id);
    stack.push(...(childrenByManager.get(id) ?? []));
  }
  return result;
}
