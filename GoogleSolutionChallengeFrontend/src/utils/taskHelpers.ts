import type { Opportunity } from "../api/auth";

export function hasValidCoordinates(coords?: [number, number] | number[]): boolean {
  if (!Array.isArray(coords) || coords.length !== 2) return false;
  const [lng, lat] = coords.map(Number);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
  if (lng === 0 && lat === 0) return false;
  return lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;
}

export function getCategoryColor(cat: string): string {
  const c = (cat || "").toLowerCase();
  if (c.includes("food")) return "orange";
  if (c.includes("medical") || c.includes("health")) return "pink";
  if (c.includes("disaster")) return "red";
  if (c.includes("shelter")) return "blue";
  if (c.includes("water")) return "cyan";
  if (c.includes("education")) return "purple";
  if (c.includes("environment")) return "green";
  return "purple";
}

export function formatCategoryLabel(cat?: string): string {
  if (!cat) return "General";
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

export function getUrgencyMeta(urgency?: string): {
  label: string;
  color: "red" | "yellow" | "green";
} {
  const u = (urgency || "").toLowerCase();
  if (u === "high" || u === "critical") return { label: "Urgent", color: "red" };
  if (u === "medium") return { label: "Medium", color: "yellow" };
  return { label: "Low", color: "green" };
}

export function formatScheduleDate(ds?: string): string {
  if (!ds) return "Flexible schedule";
  const d = new Date(ds);
  if (Number.isNaN(d.getTime())) return "Flexible schedule";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatRelativeTime(ds?: string): string {
  if (!ds) return "";
  const date = new Date(ds);
  if (Number.isNaN(date.getTime())) return "";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function openTaskDetail(task: Opportunity): void {
  sessionStorage.setItem("selectedTask", JSON.stringify(task));
  window.location.hash = `task-detail?id=${encodeURIComponent(task._id)}`;
}

export function getDisplayName(email?: string, name?: string): string {
  if (name && name.trim()) return name.trim();
  if (email && email.includes("@")) {
    const local = email.split("@")[0].replace(/[._-]+/g, " ");
    return local.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "Volunteer";
}

export const CATEGORY_OPTIONS = [
  { value: "food", label: "Food & Meals" },
  { value: "medical", label: "Medical & Healthcare" },
  { value: "disaster", label: "Disaster Relief" },
  { value: "education", label: "Education" },
  { value: "shelter", label: "Shelter & Clothing" },
  { value: "water", label: "Water & Sanitation" },
  { value: "environment", label: "Environment" },
  { value: "general", label: "General Community" },
];
