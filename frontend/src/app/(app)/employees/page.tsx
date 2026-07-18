"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { hasPermission, roleLabel, type Role } from "@/lib/rbac";
import { getErrorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/utils";
import { importEmployeesCsv, listEmployees } from "@/services/employee.service";
import { listDepartments } from "@/services/department.service";
import type { Department, Employee, Pagination } from "@/types/api";

export default function EmployeesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const canList = hasPermission(user?.role, "employees:list");
  const canCreate = hasPermission(user?.role, "employees:create");
  const canImport = hasPermission(user?.role, "employees:import");

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [q, setQ] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "joiningDate">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [importMsg, setImportMsg] = useState("");

  useEffect(() => {
    if (!authLoading && !canList && user?.employeeId) {
      router.replace(`/employees/${user.employeeId}`);
    }
  }, [authLoading, canList, user?.employeeId, router]);

  const load = useCallback(async () => {
    if (!canList) return;
    setLoading(true);
    try {
      const result = await listEmployees({
        q: q || undefined,
        departmentId: departmentId || undefined,
        status: status || undefined,
        role: roleFilter || undefined,
        sortBy,
        sortOrder,
        page,
        pageSize: 10,
      });
      setEmployees(result.employees);
      setPagination(result.pagination);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [canList, q, departmentId, status, roleFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    listDepartments().then((r) => setDepartments(r.departments)).catch(() => undefined);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);

  if (!canList) {
    return <main className="p-8 text-center text-sm text-[var(--muted)]">Redirecting…</main>;
  }

  return (
    <>
      <Header
        title="Employees"
        subtitle="Search, filter, sort, paginate"
        actions={
          <div className="flex gap-2">
            {canImport && (
              <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] px-3 text-xs">
                <Upload className="h-4 w-4" /> CSV
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const text = await file.text();
                      const r = await importEmployeesCsv(text);
                      setImportMsg(`Imported ${r.imported}, failed ${r.failed}`);
                      await load();
                    } catch (err) {
                      setError(getErrorMessage(err));
                    }
                  }}
                />
              </label>
            )}
            {canCreate && (
              <Link href="/employees/new">
                <Button size="sm"><Plus className="h-4 w-4" /> Add</Button>
              </Link>
            )}
          </div>
        }
      />
      <main className="flex-1 space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <Card>
          <CardBody className="grid gap-3 md:grid-cols-5">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--card)] py-2 pl-9 pr-3 text-sm"
                placeholder="Search name or email"
                value={q}
                onChange={(e) => { setPage(1); setQ(e.target.value); }}
              />
            </div>
            <Select value={departmentId} onChange={(e) => { setPage(1); setDepartmentId(e.target.value); }} placeholder="Department" options={departments.map((d) => ({ value: d.id, label: d.name }))} />
            <Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} placeholder="Status" options={[{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }]} />
            <Select value={roleFilter} onChange={(e) => { setPage(1); setRoleFilter(e.target.value); }} placeholder="Role" options={[{ value: "SUPER_ADMIN", label: "Super Admin" }, { value: "HR_MANAGER", label: "HR Manager" }, { value: "EMPLOYEE", label: "Employee" }]} />
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as "name" | "joiningDate")} options={[{ value: "name", label: "Name" }, { value: "joiningDate", label: "Joining date" }]} />
            <Select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as "asc" | "desc")} options={[{ value: "asc", label: "Asc" }, { value: "desc", label: "Desc" }]} />
          </CardBody>
        </Card>
        {error && <Alert>{error}</Alert>}
        {importMsg && <Alert variant="info">{importMsg}</Alert>}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Designation</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loading && <tr><td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">Loading…</td></tr>}
                {!loading && employees.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-mono text-xs">{e.employeeCode}</td>
                    <td className="px-4 py-3">
                      <Link href={`/employees/${e.id}`} className="flex items-center gap-2 font-medium hover:text-teal-700">
                        <Avatar firstName={e.firstName} lastName={e.lastName} color={e.avatarColor} imageUrl={e.profileImage} size="sm" />
                        {e.firstName} {e.lastName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{e.designation}</td>
                    <td className="px-4 py-3">{e.department?.name ?? "—"}</td>
                    <td className="px-4 py-3">{roleLabel((e.role || e.user?.role || "EMPLOYEE") as Role)}</td>
                    <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                    <td className="px-4 py-3 text-[var(--muted)]">{formatDate(e.joiningDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        {pagination && (
          <div className="flex items-center justify-between text-sm">
            <p className="text-[var(--muted)]">Page {pagination.page} / {pagination.totalPages} · {pagination.total} total</p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <Button size="sm" variant="secondary" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
