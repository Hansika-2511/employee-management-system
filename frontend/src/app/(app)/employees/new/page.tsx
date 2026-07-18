"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { assignableRoles, hasPermission, roleLabel } from "@/lib/rbac";
import { getErrorMessage } from "@/lib/api-error";
import { hasFieldErrors, validateEmployeeForm } from "@/lib/validation";
import { createEmployee, listEmployees } from "@/services/employee.service";
import { listDepartments } from "@/services/department.service";
import type { Department, Employee } from "@/types/api";

export default function NewEmployeePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const canCreate = hasPermission(user?.role, "employees:create");
  const canSeeSalary = hasPermission(user?.role, "employees:view_salary");
  const roles = assignableRoles(user?.role);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", designation: "",
    status: "ACTIVE", joiningDate: new Date().toISOString().slice(0, 10),
    salary: "", departmentId: "", managerId: "", role: "EMPLOYEE", profileImage: "",
  });

  useEffect(() => {
    if (!authLoading && !canCreate) router.replace("/employees");
  }, [authLoading, canCreate, router]);

  useEffect(() => {
    Promise.all([listDepartments(), listEmployees({ pageSize: 100 })])
      .then(([d, e]) => {
        setDepartments(d.departments);
        setManagers(e.employees);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errors = validateEmployeeForm({
      firstName: form.firstName, lastName: form.lastName, email: form.email,
      phone: form.phone, designation: form.designation, joiningDate: form.joiningDate,
      salary: form.salary, profileImage: form.profileImage,
    });
    if (hasFieldErrors(errors)) {
      setError(Object.values(errors)[0] || "Validation failed");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await createEmployee({
        firstName: form.firstName, lastName: form.lastName, email: form.email,
        phone: form.phone || null, designation: form.designation, status: form.status,
        joiningDate: form.joiningDate, salary: form.salary ? Number(form.salary) : null,
        departmentId: form.departmentId || null, managerId: form.managerId || null,
        role: form.role, profileImage: form.profileImage || null,
      });
      router.push(`/employees/${result.employee.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  }

  return (
    <>
      <Header title="Add employee" actions={<Link href="/employees"><Button variant="secondary" size="sm"><ArrowLeft className="h-4 w-4" />Back</Button></Link>} />
      <main className="px-4 py-6 sm:px-6 lg:px-8">
        <Card className="mx-auto max-w-3xl">
          <CardHeader title="Employee details" />
          <CardBody>
            <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              <Input label="Last name" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Input label="Designation" required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
              <Input label="Joining date" type="date" required value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
              <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={[{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }]} />
              <Select label="Department" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} placeholder="Select" options={departments.map((d) => ({ value: d.id, label: d.name }))} />
              <Select label="Manager" value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} placeholder="Select" options={managers.map((m) => ({ value: m.id, label: `${m.firstName} ${m.lastName}` }))} />
              <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={roles.map((r) => ({ value: r, label: roleLabel(r) }))} />
              {canSeeSalary && <Input label="Salary" type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />}
              <Input label="Profile image URL" value={form.profileImage} onChange={(e) => setForm({ ...form, profileImage: e.target.value })} className="sm:col-span-2" />
              {error && <div className="sm:col-span-2"><Alert>{error}</Alert></div>}
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Link href="/employees"><Button type="button" variant="secondary">Cancel</Button></Link>
                <Button type="submit" loading={loading}>Create</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </main>
    </>
  );
}
