"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type { OrgNode } from "@/types/api";

function OrgNodeCard({ node, depth = 0 }: { node: OrgNode; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children.length > 0;

  return (
    <li>
      <div
        className={cn(
          "flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3",
          depth === 0 && "ring-1 ring-teal-600/15"
        )}
      >
        {hasChildren ? (
          <button type="button" onClick={() => setExpanded((v) => !v)} className="p-1">
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <span className="w-6" />
        )}
        <Avatar firstName={node.firstName} lastName={node.lastName} color={node.avatarColor} imageUrl={node.profileImage} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/employees/${node.id}`} className="text-sm font-semibold hover:text-teal-700">
              {node.firstName} {node.lastName}
            </Link>
            <StatusBadge status={node.status} />
          </div>
          <p className="truncate text-xs text-[var(--muted)]">
            {node.designation}
            {node.department ? ` · ${node.department.name}` : ""}
          </p>
        </div>
      </div>
      {hasChildren && expanded && (
        <ul className="mt-2 ml-4 space-y-2 border-l-2 border-[var(--border)] pl-4">
          {node.children.map((child) => (
            <OrgNodeCard key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function OrgTree({ roots }: { roots: OrgNode[] }) {
  if (!roots.length) {
    return <p className="py-12 text-center text-sm text-[var(--muted)]">No hierarchy data.</p>;
  }
  return (
    <ul className="space-y-3">
      {roots.map((root) => (
        <OrgNodeCard key={root.id} node={root} />
      ))}
    </ul>
  );
}
