import { ApiError } from "@/lib/api-error";
import { clearAccessToken, getAccessToken } from "@/lib/token-storage";
import type { ApiErrorBody, ApiSuccessBody } from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:4000";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
};

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getAccessToken();
    if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, {
      ...rest,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Unable to reach the API. Check that the backend is running.",
      0,
      "NETWORK_ERROR"
    );
  }

  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | null;
    if (response.status === 401) clearAccessToken();
    throw new ApiError(
      errorBody?.error?.message || `Request failed (${response.status})`,
      response.status,
      errorBody?.error?.code || "HTTP_ERROR",
      errorBody?.error?.details
    );
  }

  const successBody = payload as ApiSuccessBody<T> | null;
  if (!successBody || successBody.success !== true) {
    throw new ApiError("Malformed API response", response.status, "MALFORMED_RESPONSE");
  }

  return successBody.data;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
