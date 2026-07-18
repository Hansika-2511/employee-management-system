"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/api-error";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("admin@ems.local");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password"));
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">Loading…</div>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-800 text-white">
            <Briefcase className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold">Sign in to EMS</h1>
            <p className="text-sm text-[var(--muted)]">JWT + RBAC workforce platform</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="relative">
            <Input label="Password" type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="absolute right-3 top-[34px] text-[var(--muted)]" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" loading={submitting}>Sign in</Button>
        </form>
        <div className="grid grid-cols-3 gap-2 text-xs">
          {[
            ["admin@ems.local", "Super Admin"],
            ["hr@ems.local", "HR Manager"],
            ["employee@ems.local", "Employee"],
          ].map(([em, label]) => (
            <button
              key={em}
              type="button"
              className="rounded-lg border border-[var(--border)] px-2 py-2"
              onClick={() => { setEmail(em); setPassword("password123"); }}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-[var(--muted)]">Password: password123</p>
      </div>
    </div>
  );
}
