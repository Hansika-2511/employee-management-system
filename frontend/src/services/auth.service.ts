import { api } from "@/lib/api-client";
import { clearAccessToken, setAccessToken } from "@/lib/token-storage";
import type { AuthUser, LoginResponse } from "@/types/api";

export async function login(email: string, password: string): Promise<LoginResponse> {
  const data = await api.post<LoginResponse>(
    "/auth/login",
    { email, password },
    { auth: false }
  );
  setAccessToken(data.token);
  return data;
}

export async function logout(): Promise<void> {
  try {
    await api.post("/auth/logout", {});
  } catch {
    // clear local session anyway
  } finally {
    clearAccessToken();
  }
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const data = await api.get<{ user: AuthUser }>("/auth/me");
  return data.user;
}
