/**
 * router.tsx
 * Minimal hash-based SPA router with query-param support and auth gating.
 */

import type { ComponentType } from "react";
import { useState, useEffect } from "react";
import { getToken, getUser } from "./api/api";
import { getRouteName, redirectAfterAuth } from "./navigation";

import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import ProfileSetupPage from "./pages/ProfileSetup";
import DashboardPage from "./pages/Dashboard";
import TasksPage from "./pages/Tasks";
import TaskDetailPage from "./pages/TaskDetail";
import ProfilePage from "./pages/Profile";
import ReportPage from "./pages/Report";
import ProfileEditPage from "./pages/ProfileEdit";

const ROUTES: Record<string, ComponentType> = {
  login: LoginPage,
  signup: SignupPage,
  "profile-setup": ProfileSetupPage,
  dashboard: DashboardPage,
  tasks: TasksPage,
  "task-detail": TaskDetailPage,
  profile: ProfilePage,
  report: ReportPage,
  "profile-edit": ProfileEditPage,
};

const ROUTE_TITLES: Record<string, string> = {
  login: "Sign In",
  signup: "Create Account",
  "profile-setup": "Profile Setup",
  dashboard: "Dashboard",
  tasks: "Discover Tasks",
  "task-detail": "Task Details",
  profile: "Your Impact",
  report: "Report Crisis",
  "profile-edit": "Edit Profile",
};

const PROTECTED_ROUTES = new Set([
  "profile-setup",
  "dashboard",
  "tasks",
  "task-detail",
  "profile",
  "report",
  "profile-edit",
]);

export default function Router() {
  const [route, setRoute] = useState<string>(getRouteName);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteName());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const title = ROUTE_TITLES[route] || "Smart Aid";
    document.title = `${title} — Smart Aid`;

    const token = getToken();
    const user = getUser();

    if (token && (route === "login" || route === "signup")) {
      redirectAfterAuth(user?.isProfileComplete ?? user?.profileCompleted ?? true);
      return;
    }

    if (!token && PROTECTED_ROUTES.has(route)) {
      window.location.hash = "login";
    }
  }, [route]);

  const Page = ROUTES[route] ?? LoginPage;
  return <Page />;
}
