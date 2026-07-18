"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { OrgTree } from "@/components/hierarchy/OrgTree";
import { Alert } from "@/components/ui/Alert";
import { getErrorMessage } from "@/lib/api-error";
import { getHierarchy } from "@/services/hierarchy.service";
import type { OrgNode } from "@/types/api";

export default function HierarchyPage() {
  const [roots, setRoots] = useState<OrgNode[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void getHierarchy()
      .then((d) => { setRoots(d.roots); setTotal(d.total); })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Header title="Org Hierarchy" subtitle="Reporting structure" />
      <main className="px-4 py-6 sm:px-6 lg:px-8">
        {error && <Alert className="mb-4">{error}</Alert>}
        <Card>
          <CardHeader title="Organization tree" description={loading ? "Loading…" : `${total} active employees`} />
          <CardBody>{loading ? <p className="text-sm text-[var(--muted)]">Loading…</p> : <OrgTree roots={roots} />}</CardBody>
        </Card>
      </main>
    </>
  );
}
