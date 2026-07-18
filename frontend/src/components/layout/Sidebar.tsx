"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Network,
  Building2,
  LogOut,
  X,
  Briefcase,
  UserRound,
  Moon,
  Sun,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { hasPermission, roleLabel, roleBadgeClass, type Role } from "@/lib/rbac";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const role = user?.role as Role | undefined;
  const canList = hasPermission(role, "employees:list");
  const nameParts = (user?.name || "User").split(" ");
  const firstName = nameParts[0] || "U";
  const lastName = nameParts.slice(1).join(" ") || firstName;

  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: true },
    {
      href: canList ? "/employees" : user?.employeeId ? `/employees/${user.employeeId}` : "/dashboard",
      label: canList ? "Employees" : "My Profile",
      icon: canList ? Users : UserRound,
      show: true,
    },
    { href: "/hierarchy", label: "Org Hierarchy", icon: Network, show: true },
    { href: "/departments", label: "Departments", icon: Building2, show: canList },
  ].filter((i) => i.show);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-slate-900/40 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[var(--sidebar)] text-slate-200 transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/5 px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
              <Briefcase className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">EMS</p>
              <p className="text-[11px] text-slate-400">Workforce platform</p>
            </div>
          </Link>
          <button type="button" className="p-1.5 lg:hidden" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                  active ? "bg-teal-500/15 text-teal-100" : "text-slate-300 hover:bg-white/5"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-white/5 p-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <Avatar
              firstName={firstName}
              lastName={lastName}
              color={user?.avatarColor}
              imageUrl={user?.profileImage}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user?.name}</p>
              <span className={cn("mt-0.5 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset", roleBadgeClass(role || "EMPLOYEE"))}>
                {roleLabel(role || "EMPLOYEE")}
              </span>
            </div>
            <button type="button" onClick={() => void logout()} className="p-2 text-slate-400" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
