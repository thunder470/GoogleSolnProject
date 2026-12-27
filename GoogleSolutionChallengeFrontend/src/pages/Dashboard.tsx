import { useState, useEffect, useMemo, useRef } from "react";
import {
  fetchProfile,
  fetchOpportunities,
  fetchRecommendations,
  fetchDashboardStats,
  logout,
} from "../api/auth";
import type { ProfileData, Opportunity, DashboardStatsResponse } from "../api/auth";
import { getToken, isAuthFailure } from "../api/api";
import { navigate } from "../navigation";
import AppShell from "../components/AppShell";
import {
  getCategoryColor,
  formatCategoryLabel,
  formatScheduleDate,
  openTaskDetail,
  getDisplayName,
} from "../utils/taskHelpers";

const PinIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const ClockIcon = () => (
  <svg className="purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
const PeopleIcon = () => (
  <svg className="green" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
  </svg>
);
const SirenIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 2h4" />
    <path d="M12 14v4" />
    <path d="M6 10c0-3.3 2.7-6 6-6s6 2.7 6 6v4H6v-4z" />
  </svg>
);
const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export default function DashboardPage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [recommended, setRecommended] = useState<Opportunity[]>([]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [modalMode, setModalMode] = useState<"urgent" | "recommended" | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!getToken()) {
      navigate("login");
      return;
    }

    let cancelled = false;
    Promise.all([
      fetchProfile(),
      fetchOpportunities({ limit: 100 }),
      fetchRecommendations(8).catch(() => []),
      fetchDashboardStats().catch(() => null),
    ])
      .then(([prof, opps, recs, dashStats]) => {
        if (cancelled) return;
        setProfile(prof);
        setOpportunities(opps?.items || []);
        setRecommended(Array.isArray(recs) ? recs : []);
        setStats(dashStats);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isAuthFailure(err)) {
          logout();
          navigate("login");
        } else {
          setError(err instanceof Error ? err.message : "Failed to load dashboard data");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync native <dialog> state with modalMode
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalMode !== null) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [modalMode]);

  const urgentTasks = useMemo(
    () => opportunities.filter((o) => o.urgency === "high"),
    [opportunities]
  );

  const modalTasks = modalMode === "urgent" ? urgentTasks : recommended;
  const modalTitle =
    modalMode === "urgent" ? "All Urgent Tasks" : "Personalized Matches";
  const userName = getDisplayName(profile?.email, profile?.name);

  function renderTaskCard(task: Opportunity, variant: "urgent" | "recommended") {
    const needed = task.requirements?.peopleNeeded || 1;
    const joined = task.participants?.length || 0;
    const spotsLeft = Math.max(0, needed - joined);

    return (
      <article key={task._id} className="ds-task-card">
        <div className="ds-card-tags">
          <span className={`ds-tag ${getCategoryColor(task.category)}`}>
            {formatCategoryLabel(task.category)}
          </span>
          {variant === "urgent" ? (
            <span className="ds-tag red">Urgent</span>
          ) : (
            <span className="ds-tag outline-green">
              {task.matchPercent ? `${task.matchPercent}% match` : "Recommended"}
            </span>
          )}
        </div>

        <h3 className="ds-task-title">{task.title}</h3>

        <div className="ds-task-details">
          <div className="ds-detail-row">
            <PinIcon />
            <span>{task.location?.address || "Location flexible"}</span>
          </div>
          <div className="ds-detail-row">
            <ClockIcon />
            <span>{formatScheduleDate(task.schedule?.startTime)}</span>
          </div>
          <div className="ds-detail-row">
            <PeopleIcon />
            <span>
              {spotsLeft > 0 ? `${spotsLeft} spots left` : "Full"} ({needed} needed)
            </span>
          </div>
        </div>

        {variant === "recommended" && task.matchReasons && task.matchReasons.length > 0 && (
          <div className="ds-match-reason">{task.matchReasons[0]}</div>
        )}

        <button
          type="button"
          className={`ds-card-btn ${variant === "urgent" ? "primary" : "secondary"}`}
          onClick={() => {
            setModalMode(null);
            openTaskDetail(task);
          }}
        >
          {variant === "urgent" ? "View & Join" : "Learn More"}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </article>
    );
  }

  return (
    <AppShell
      activeRoute="dashboard"
      title={`Welcome back, ${userName}`}
      subtitle="Ready to make a difference in your community today?"
      headerExtra={
        <button
          type="button"
          className="ds-card-btn primary"
          style={{ width: "auto", padding: "9px 16px" }}
          onClick={() => navigate("report")}
        >
          + Report Crisis
        </button>
      }
    >
      <div className="ds-content">
        {loading ? (
          <div className="ds-state-box" role="status">
            <div className="ds-spinner" />
            <p>Loading your volunteer dashboard…</p>
          </div>
        ) : error ? (
          <div className="ds-state-box error" role="alert">
            <p>{error}</p>
          </div>
        ) : (
          <>
            {/* Overview Stats Strip */}
            <section className="ds-stats-grid ds-section-anim" aria-label="Platform overview">
              <div className="ds-stat-card accent-blue">
                <span className="ds-stat-label">Active Needs</span>
                <span className="ds-stat-value">
                  {stats?.activeOpportunities ?? opportunities.length}
                </span>
                <span className="ds-stat-sub">Open volunteer opportunities</span>
              </div>
              <div className="ds-stat-card accent-red">
                <span className="ds-stat-label">Urgent Cases</span>
                <span className="ds-stat-value">
                  {stats?.highUrgencyCount ?? urgentTasks.length}
                </span>
                <span className="ds-stat-sub">Immediate response requested</span>
              </div>
              <div className="ds-stat-card">
                <span className="ds-stat-label">People Affected</span>
                <span className="ds-stat-value">
                  {(stats?.totalPeopleAffected ?? 0).toLocaleString()}
                </span>
                <span className="ds-stat-sub">Across active reports</span>
              </div>
              <div className="ds-stat-card accent-green">
                <span className="ds-stat-label">Your Tasks</span>
                <span className="ds-stat-value">
                  {profile?.activitySummary?.joinedCount ?? 0}
                </span>
                <span className="ds-stat-sub">
                  {profile?.stats?.tasksCompleted ?? 0} completed · Rank #
                  {profile?.activitySummary?.rank ?? "-"}
                </span>
              </div>
            </section>

            {/* Urgent Tasks */}
            <section className="ds-section-anim">
              <div className="ds-section-header">
                <div className="ds-section-title">
                  <div className="ds-section-icon red">
                    <SirenIcon />
                  </div>
                  <h2>Urgent Tasks</h2>
                  <span className="ds-section-tag">{urgentTasks.length} Active</span>
                </div>
                {urgentTasks.length > 0 && (
                  <button
                    type="button"
                    className="ds-view-all"
                    onClick={() => setModalMode("urgent")}
                  >
                    View all
                  </button>
                )}
              </div>

              {urgentTasks.length > 0 ? (
                <div className="ds-cards-grid">
                  {urgentTasks.slice(0, 4).map((t) => renderTaskCard(t, "urgent"))}
                </div>
              ) : (
                <div className="ds-empty-card">
                  No urgent tasks reported right now. Explore all open opportunities on the Discover Tasks page.
                </div>
              )}
            </section>

            {/* Recommended for You */}
            <section className="ds-section-anim">
              <div className="ds-section-header">
                <div className="ds-section-title">
                  <div className="ds-section-icon yellow">
                    <StarIcon />
                  </div>
                  <h2>Recommended for You</h2>
                  <span className="ds-section-tag" style={{ background: "#2563eb" }}>
                    {recommended.length} Matches
                  </span>
                </div>
                {recommended.length > 0 && (
                  <button
                    type="button"
                    className="ds-view-all"
                    onClick={() => setModalMode("recommended")}
                  >
                    View all
                  </button>
                )}
              </div>

              {recommended.length > 0 ? (
                <div className="ds-cards-grid">
                  {recommended.slice(0, 4).map((t) => renderTaskCard(t, "recommended"))}
                </div>
              ) : (
                <div className="ds-empty-card">
                  Update your skills and interests in your profile to receive tailored matches.
                </div>
              )}
            </section>

            {/* Quick Navigation */}
            <section className="ds-section-anim">
              <div className="ds-section-header">
                <div className="ds-section-title">
                  <h2>Quick Actions</h2>
                </div>
              </div>
              <div className="ds-quick-actions">
                <button
                  type="button"
                  className="ds-card-btn primary"
                  style={{ width: "auto", padding: "11px 20px" }}
                  onClick={() => navigate("tasks")}
                >
                  Browse All Opportunities
                </button>
                <button
                  type="button"
                  className="ds-card-btn secondary"
                  style={{ width: "auto", padding: "11px 20px" }}
                  onClick={() => navigate("profile")}
                >
                  View Impact Report
                </button>
                <button
                  type="button"
                  className="ds-card-btn secondary"
                  style={{ width: "auto", padding: "11px 20px" }}
                  onClick={() => navigate("profile-edit")}
                >
                  Update Skills &amp; Location
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Native modal dialog for View All */}
      <dialog
        ref={dialogRef}
        className="ds-dialog"
        aria-labelledby="view-all-dialog-title"
        onClose={() => setModalMode(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setModalMode(null);
        }}
      >
        <div className="ds-modal-header">
          <h2 id="view-all-dialog-title">
            {modalMode === "urgent" ? <SirenIcon /> : <StarIcon />}
            {modalTitle}
          </h2>
          <button
            type="button"
            className="ds-close-btn"
            aria-label="Close dialog"
            onClick={() => setModalMode(null)}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="ds-modal-content">
          {modalTasks.length > 0 ? (
            modalTasks.map((t) =>
              renderTaskCard(t, modalMode === "urgent" ? "urgent" : "recommended")
            )
          ) : (
            <div className="ds-empty-card" style={{ gridColumn: "1 / -1" }}>
              No tasks available in this view right now.
            </div>
          )}
        </div>
      </dialog>
    </AppShell>
  );
}
