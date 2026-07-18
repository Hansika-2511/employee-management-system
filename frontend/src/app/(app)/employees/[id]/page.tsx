"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { assignableRoles, hasPermission, roleLabel, type Role } from "@/lib/rbac";
import { getErrorMessage } from "@/lib/api-error";
import { formatCurrency, formatDate } from "@/lib/utils";
import { deleteEmployee, getEmployee, listEmployees, updateEmployee } from "@/services/employee.service";
import { listDepartments } from "@/services/department.service";
import type { Department, Employee } from "@/types/api";

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const isSelf = user?.employeeId === id;
  const canEditAny = hasPermission(user?.role, "employees:update_any");
  const canEdit = canEditAny || isSelf;
  const canDelete = hasPermission(user?.role, "employees:delete");
  const canSeeSalary = hasPermission(user?.role, "employees:view_salary") || isSelf;
  const roles = assignableRoles(user?.role);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", designation: "",
    status: "ACTIVE", joiningDate: "", salary: "", departmentId: "",
    managerId: "", role: "EMPLOYEE", profileImage: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { employee: e } = await getEmployee(id);
      setEmployee(e);
      setForm({
        firstName: e.firstName, lastName: e.lastName, email: e.email,
        phone: e.phone ?? "", designation: e.designation, status: e.status,
        joiningDate: e.joiningDate.slice(0, 10),
        salary: e.salary != null ? String(e.salary) : "",
        departmentId: e.departmentId ?? e.department?.id ?? "",
        managerId: e.managerId ?? e.manager?.id ?? "",
        role: (e.role || e.user?.role || "EMPLOYEE") as string,
        profileImage: e.profileImage ?? "",
      });
    } catch (err) {
      setError(getErrorMessage(err));
      setEmployee(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!editing || !canEditAny) return;
    Promise.all([listDepartments(), listEmployees({ pageSize: 100 })])
      .then(([d, e]) => {
        setDepartments(d.departments);
        setManagers(e.employees.filter((x) => x.id !== id));
      })
      .catch(() => undefined);
  }, [editing, canEditAny, id]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (canEditAny) {
        await updateEmployee(id, {
          firstName: form.firstName, lastName: form.lastName, email: form.email,
          phone: form.phone || null, designation: form.designation, status: form.status,
          joiningDate: form.joiningDate, salary: form.salary ? Number(form.salary) : null,
          departmentId: form.departmentId || null, managerId: form.managerId || null,
          role: form.role, profileImage: form.profileImage || null,
        });
      } else {
        await updateEmployee(id, {
          firstName: form.firstName, lastName: form.lastName,
          phone: form.phone || null, profileImage: form.profileImage || null,
        });
      }
      setEditing(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="p-8 text-center text-[var(--muted)]">Loading…</main>;
  if (!employee) {
    return (
      <main className="p-8 text-center">
        <p>{error || "Not found"}</p>
        <Link href="/dashboard" className="text-teal-700">Back</Link>
      </main>
    );
  }

  const displayRole = (employee.role || employee.user?.role || "EMPLOYEE") as Role;

  return (
    <>
      <Header
        title={`${employee.firstName} ${employee.lastName}`}
        subtitle={employee.designation}
        actions={
          <div className="flex gap-2">
            <Link href={hasPermission(user?.role, "employees:list") ? "/employees" : "/dashboard"}>
              <Button variant="secondary" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            {canEdit && !editing && <Button size="sm" variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit</Button>}
            {canDelete && (
              <Button size="sm" variant="danger" loading={saving} onClick={async () => {
                if (!confirm("Soft-delete this employee?")) return;
                try { await deleteEmployee(id); router.push("/employees"); }
                catch (err) { setError(getErrorMessage(err)); }
              }}><Trash2 className="h-4 w-4" /></Button>
            )}
          </div>
        }
      />
      <main className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error && <Alert>{error}</Alert>}
        {!editing ? (
          <>
            <Card>
              <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar firstName={employee.firstName} lastName={employee.lastName} color={employee.avatarColor} imageUrl={employee.profileImage} size="lg" />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold">{employee.firstName} {employee.lastName}</h2>
                    <StatusBadge status={employee.status} />
                    <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs dark:bg-white/10">{employee.employeeCode}</span>
                    <span className="text-xs text-violet-700 dark:text-violet-300">{roleLabel(displayRole)}</span>
                  </div>
                  <p className="text-[var(--muted)]">{employee.designation}</p>
                  <p className="text-sm">Email: {employee.email}</p>
                  <p className="text-sm">Phone: {employee.phone || "—"}</p>
                  <p className="text-sm">Department: {employee.department?.name || "—"}</p>
                  <p className="text-sm">Joined: {formatDate(employee.joiningDate)}</p>
                  {canSeeSalary && <p className="text-sm">Salary: {formatCurrency(employee.salary)}</p>}
                </div>
              </CardBody>
            </Card>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Manager" />
                <CardBody>
                  {employee.manager ? (
                    <Link href={`/employees/${employee.manager.id}`} className="font-medium hover:text-teal-700">
                      {employee.manager.firstName} {employee.manager.lastName}
                    </Link>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">No manager</p>
                  )}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title={`Direct reports (${employee.directReports?.length ?? 0})`} />
                <CardBody className="space-y-2">
                  {(employee.directReports ?? []).map((r) => (
                    <Link key={r.id} href={`/employees/${r.id}`} className="block text-sm hover:text-teal-700">
                      {r.firstName} {r.lastName} · {r.designation}
                    </Link>
                  ))}
                  {(employee.directReports?.length ?? 0) === 0 && (
                    <p className="text-sm text-[var(--muted)]">None</p>
                  )}
                </CardBody>
              </Card>
            </div>
          </>
        ) : (
          <Card className="mx-auto max-w-3xl">
            <CardHeader title={canEditAny ? "Edit employee" : "Edit my profile"} />
            <CardBody>
              <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
                <Input label="First name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                <Input label="Last name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <Input label="Profile image URL" value={form.profileImage} onChange={(e) => setForm({ ...form, profileImage: e.target.value })} />
                {canEditAny && (
                  <>
                    <Input label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    <Input label="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
                    <Input label="Joining date" type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
                    <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={[{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }]} />
                    <Select label="Department" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} placeholder="Select" options={departments.map((d) => ({ value: d.id, label: d.name }))} />
                    <Select label="Manager" value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} placeholder="Select" options={managers.map((m) => ({ value: m.id, label: `${m.firstName} ${m.lastName}` }))} />
                    {roles.length > 0 && <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={roles.map((r) => ({ value: r, label: roleLabel(r) }))} />}
                    {canSeeSalary && <Input label="Salary" type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />}
                  </>
                )}
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button type="submit" loading={saving}>Save</Button>
                </div>
              </form>
            </CardBody>
          </Card>
        )}
      </main>
    </>
  );
}
