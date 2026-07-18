export function pickAvatarColor(seed: string): string {
  const colors = [
    "#0d9488",
    "#0891b2",
    "#4f46e5",
    "#7c3aed",
    "#db2777",
    "#ea580c",
    "#16a34a",
    "#ca8a04",
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

type EmployeeShape = {
  salary?: number | null;
  [key: string]: unknown;
};

export function stripSalaryIfNeeded<T extends EmployeeShape>(
  employee: T,
  canViewSalary: boolean
): T {
  if (canViewSalary) return employee;
  const { salary: _s, ...rest } = employee;
  return rest as T;
}

export function stripSalaryList<T extends EmployeeShape>(
  employees: T[],
  canViewSalary: boolean
): T[] {
  return employees.map((e) => stripSalaryIfNeeded(e, canViewSalary));
}
