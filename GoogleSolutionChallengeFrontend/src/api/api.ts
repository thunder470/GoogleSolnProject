/**
 * api.ts
 * Core fetch wrapper + session helpers.
 *
 * Base URL resolution:
 *   - LOCAL DEV:   VITE_API_URL is empty -> "/api" (proxied by Vite to localhost:3000)
 *   - PRODUCTION:  VITE_API_URL from .env.production
 */
export const API_BASE: string =
  import.meta.env.VITE_API_URL || "/api";

export interface StoredUser {
  id?: string;
  name?: string;
  email: string;
  isProfileComplete: boolean;
  profileCompleted?: boolean;
}

export class ApiClientError extends Error {
  status: number;
  isAuthError: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.isAuthError = status === 401;
  }
}

export function isAuthFailure(err: unknown): boolean {
  if (err instanceof ApiClientError) return err.isAuthError;
  if (err instanceof Error) {
    return (
      err.message.startsWith("AUTH_ERROR:") ||
      /invalid token|token expired|no token provided/i.test(err.message)
    );
  }
  return false;
}

export function getToken(): string | null {
  return localStorage.getItem("token");
}

export function setToken(token: string): void {
  localStorage.setItem("token", token);
}

export function getUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
}

export function setUser(user: StoredUser): void {
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: Record<string, unknown>;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new ApiClientError(
      `Server returned a non-JSON response (HTTP ${response.status})`,
      response.status
    );
  }

  if (!response.ok) {
    const msg =
      (typeof data.error === "string" && data.error) ||
      (typeof data.message === "string" && data.message) ||
      `Request failed with status ${response.status}`;

    throw new ApiClientError(msg, response.status);
  }

  return data as unknown as T;
}
