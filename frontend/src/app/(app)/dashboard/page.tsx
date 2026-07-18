"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, UserCheck, UserX, Building2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart, Cell } from "recharts";
import { Header } from "@/components/layout/Header";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Alert } from "@/components/ui/Alert";
import { getErrorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/utils";
import { getDashboard } from "@/services/dashboard.service";
import type { DashboardData } from "@/types/api";

const COLORS = ["#0f766e", "#0369a1", "#7c3aed", "#ca8a04"];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void getDashboard()
      .then(setData)
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const kpi = [
    { label: "Total employees", value: data?.stats.totalEmployees, icon: Users },
    { label: "Active", value: data?.stats.activeEmployees, icon: UserCheck },
    { label: "Inactive", value: data?.stats.inactiveEmployees, icon: UserX },
    { label: "Departments", value: data?.stats.departments, icon: Building2 },
  ];

  return (
    <>
      <Header title="Dashboard" subtitle="Workforce overview" />
      <main className="flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {error && <Alert>{error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpi.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label}>
                <CardBody className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-[var(--muted)]">{item.label}</p>
                    <p className="mt-2 text-3xl font-semibold">{loading ? "—" : item.value}</p>
                  </div>
                  <Icon className="h-5 w-5 text-teal-700" />
                </CardBody>
              </Card>
            );
          })}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="By department" />
            <CardBody className="h-72">
              {data && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.byDepartment}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="By role" />
            <CardBody className="h-72">
              {data && (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.charts.byRole} dataKey="count" nameKey="label" outerRadius={90} label>
                      {data.charts.byRole.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardBody>
          </Card>
        </div>
        <Card>
          <CardHeader title="Recent joiners" action={<Link href="/employees" className="text-xs text-teal-700">Directory</Link>} />
          <CardBody className="space-y-2">
            {data?.recentHires.map((h) => (
              <Link key={h.id} href={`/employees/${h.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-black/5 dark:hover:bg-white/5">
                <Avatar firstName={h.firstName} lastName={h.lastName} color={h.avatarColor} imageUrl={h.profileImage} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{h.firstName} {h.lastName}</p>
                  <p className="text-xs text-[var(--muted)]">{h.designation}</p>
                </div>
                <span className="text-xs text-[var(--muted)]">{formatDate(h.joiningDate)}</span>
              </Link>
            ))}
          </CardBody>
        </Card>
      </main>
    </>
  );
}
