"use client";

import { FormEvent, useEffect, useState } from "react";
import { Building2, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { hasPermission } from "@/lib/rbac";
import { getErrorMessage } from "@/lib/api-error";
import { createDepartment, listDepartments } from "@/services/department.service";
import type { Department } from "@/types/api";

export default function DepartmentsPage() {
  const { user } = useAuth();
  const canManage = hasPermission(user?.role, "departments:manage");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const r = await listDepartments();
      setDepartments(r.departments);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  useEffect(() => { void load(); }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createDepartment({ name, description: description || null });
      setName(""); setDescription(""); setShowForm(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header
        title="Departments"
        actions={canManage ? (
          <Button size="sm" onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />{showForm ? "Cancel" : "Add"}
          </Button>
        ) : undefined}
      />
      <main className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error && <Alert>{error}</Alert>}
        {showForm && canManage && (
          <Card className="max-w-xl">
            <CardHeader title="New department" />
            <CardBody>
              <form onSubmit={onCreate} className="space-y-4">
                <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
                <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                <Button type="submit" loading={saving}>Create</Button>
              </form>
            </CardBody>
          </Card>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {departments.map((d) => (
            <Card key={d.id}>
              <CardBody className="flex gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800 dark:bg-teal-500/15">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{d.name}</h3>
                  <p className="text-sm text-[var(--muted)]">{d.description || "No description"}</p>
                  <p className="mt-2 text-xs">{d._count?.employees ?? 0} employees</p>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      </main>
    </>
  );
}
