/**
 * auth.ts
 * Typed client for all Smart Aid backend REST API endpoints.
 */

import { apiFetch, setToken, setUser, clearSession } from "./api";
import type { StoredUser } from "./api";

// ── Shared Types ────────────────────────────────────────────────────────────

export interface AuthResponse {
  token: string;
  user: StoredUser;
}

export interface ProfileStats {
  peopleHelped: number;
  hoursContributed: number;
  tasksCompleted: number;
}

export interface ProfileActivitySummary {
  joinedCount: number;
  savedCount: number;
  reportedCount: number;
  unreadNotifications: number;
  rank: number;
}

export interface ProfileData {
  _id: string;
  name?: string;
  email: string;
  isProfileComplete: boolean;
  profileCompleted?: boolean;
  skills: string[];
  interests: string[];
  availability?: string;
  location?: { address?: string };
  rankingScore: number;
  stats: ProfileStats;
  activitySummary?: ProfileActivitySummary;
}

export interface OpportunityContact {
  name?: string;
  email?: string;
  phone?: string;
  sourceText?: string;
}

export interface OpportunitySourceDetails {
  name?: string;
  url?: string;
  externalId?: string;
}

export interface OpportunityLocation {
  type?: string;
  coordinates?: [number, number];
  address?: string;
  city?: string;
  state?: string;
  country?: string;
}

export interface OpportunityCompletion {
  userId: string;
  completedAt: string;
  hoursContributed: number;
}

export interface Opportunity {
  _id: string;
  title: string;
  description: string;
  category: string;
  urgency: "low" | "medium" | "high" | string;
  sourceType?: "web" | "user" | "ngo" | string;
  sourceDetails?: OpportunitySourceDetails;
  contact?: OpportunityContact;
  location?: OpportunityLocation;
  schedule?: { startTime?: string; endTime?: string; isFlexible?: boolean };
  duration?: string;
  requirements?: {
    peopleNeeded?: number;
    skillsRequired?: string[];
    resourcesNeeded?: string[];
  };
  impact?: {
    peopleAffected?: number;
    severityScore?: number;
  };
  status?: string;
  participants?: string[];
  completedBy?: OpportunityCompletion[];
  savedBy?: string[];
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string | null;
  // Populated by /api/recommendations
  matchScore?: number;
  matchPercent?: number;
  matchReasons?: string[];
}

export interface OpportunitiesResponse {
  success: boolean;
  items: Opportunity[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MyTasksResponse {
  success: boolean;
  joined: Opportunity[];
  completed: Opportunity[];
  saved: Opportunity[];
  reported: Opportunity[];
}

export interface DashboardStatsResponse {
  success: boolean;
  totalIssues: number;
  totalPeopleAffected: number;
  totalPeopleNeeded: number;
  activeOpportunities: number;
  highUrgencyCount: number;
  archivedCount: number;
  recentActivities: Opportunity[];
}

export interface LeaderboardEntry {
  _id: string;
  name?: string;
  email: string;
  rankingScore: number;
  stats?: ProfileStats;
  location?: { address?: string };
}

export interface AppNotification {
  _id: string;
  type: "alert" | "match" | "update";
  message: string;
  data?: { opportunityId?: string; kind?: string };
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  success: boolean;
  items: AppNotification[];
  unreadCount: number;
}

export interface ReportPayload {
  title: string;
  description: string;
  category: string;
  urgency: string;
  peopleAffected: number;
  peopleNeeded?: number;
  location: { address: string };
  contact?: { name?: string; phone?: string; email?: string };
  status: "submitted" | "draft";
}

export interface ReportResponse {
  success: boolean;
  mode: "submitted" | "draft";
  opportunity: Opportunity | null;
}

// ── Auth Calls ──────────────────────────────────────────────────────────────

export async function signup(
  email: string,
  password: string,
  name?: string
): Promise<AuthResponse> {
  const data = await apiFetch<AuthResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, name }),
  });

  setToken(data.token);
  setUser(data.user);
  return data;
}

export async function login(
  email: string,
  password: string
): Promise<AuthResponse> {
  const data = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  setToken(data.token);
  setUser(data.user);
  return data;
}

export function logout(): void {
  clearSession();
}

// ── Profile Calls ───────────────────────────────────────────────────────────

export async function fetchProfile(): Promise<ProfileData> {
  return apiFetch<ProfileData>("/profile");
}

export async function setupProfile(payload: {
  name?: string;
  skills: string[];
  interests: string[];
  availability: string;
  location: { address: string };
}): Promise<ProfileData> {
  return apiFetch<ProfileData>("/profile/setup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateProfile(payload: {
  name?: string;
  skills?: string[];
  interests?: string[];
  availability?: string;
  location?: { address: string };
}): Promise<ProfileData> {
  return apiFetch<ProfileData>("/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// ── Report Calls ────────────────────────────────────────────────────────────

export async function submitReport(payload: ReportPayload): Promise<ReportResponse> {
  return apiFetch<ReportResponse>("/report", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ── Opportunity Calls ───────────────────────────────────────────────────────

export async function fetchOpportunities(params?: {
  category?: string;
  urgency?: string;
  search?: string;
  limit?: number;
}): Promise<OpportunitiesResponse> {
  const query = new URLSearchParams();
  query.set("limit", String(params?.limit ?? 100));
  if (params?.category && params.category !== "all") query.set("category", params.category);
  if (params?.urgency && params.urgency !== "all") query.set("urgency", params.urgency);
  if (params?.search) query.set("search", params.search);
  return apiFetch<OpportunitiesResponse>(`/opportunities?${query.toString()}`);
}

export async function fetchOpportunityById(id: string): Promise<Opportunity> {
  const data = await apiFetch<{ success: boolean; opportunity: Opportunity }>(
    `/opportunities/${encodeURIComponent(id)}`
  );
  return data.opportunity;
}

export async function fetchMyTasks(): Promise<MyTasksResponse> {
  return apiFetch<MyTasksResponse>("/opportunities/my-tasks");
}

export async function joinOpportunity(
  id: string
): Promise<{ success: boolean; opportunity: Opportunity; alreadyJoined: boolean }> {
  return apiFetch(`/opportunities/${encodeURIComponent(id)}/join`, {
    method: "POST",
  });
}

export async function leaveOpportunity(
  id: string
): Promise<{ success: boolean; opportunity: Opportunity }> {
  return apiFetch(`/opportunities/${encodeURIComponent(id)}/leave`, {
    method: "POST",
  });
}

export async function completeOpportunity(
  id: string,
  hoursContributed = 2
): Promise<{
  success: boolean;
  opportunity: Opportunity;
  credited: ProfileStats;
  stats?: ProfileStats;
  rankingScore?: number;
}> {
  return apiFetch(`/opportunities/${encodeURIComponent(id)}/complete`, {
    method: "POST",
    body: JSON.stringify({ hoursContributed }),
  });
}

export async function toggleSaveOpportunity(
  id: string
): Promise<{ success: boolean; saved: boolean; opportunityId: string }> {
  return apiFetch(`/opportunities/${encodeURIComponent(id)}/save`, {
    method: "POST",
  });
}

// ── Dashboard, Recommendations, Leaderboard & Notifications ─────────────────

export async function fetchDashboardStats(): Promise<DashboardStatsResponse> {
  return apiFetch<DashboardStatsResponse>("/dashboard/stats");
}

export async function fetchRecommendations(limit = 8): Promise<Opportunity[]> {
  return apiFetch<Opportunity[]>(`/recommendations?limit=${limit}`);
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  return apiFetch<LeaderboardEntry[]>("/leaderboard");
}

export async function fetchNotifications(): Promise<NotificationsResponse> {
  return apiFetch<NotificationsResponse>("/notifications");
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiFetch(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiFetch("/notifications/read-all", {
    method: "PATCH",
  });
}
