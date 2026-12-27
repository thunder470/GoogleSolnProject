/**
 * navigation.ts
 * Pure hash navigation helpers (supports optional query parameters like task-detail?id=...).
 */

import { getToken } from "./api/api";

export function navigate(hash: string): void {
  window.location.hash = hash;
}

export function getRouteName(): string {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [name] = raw.split("?");
  return name || "login";
}

export function getRouteParams(): URLSearchParams {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const queryIndex = raw.indexOf("?");
  if (queryIndex === -1) return new URLSearchParams();
  return new URLSearchParams(raw.slice(queryIndex + 1));
}

export function requireAuth(): boolean {
  if (!getToken()) {
    navigate("login");
    return false;
  }
  return true;
}

export function redirectAfterAuth(isProfileComplete: boolean): void {
  if (!isProfileComplete) {
    navigate("profile-setup");
  } else {
    navigate("dashboard");
  }
}
