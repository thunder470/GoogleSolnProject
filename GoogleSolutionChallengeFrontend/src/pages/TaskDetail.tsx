import { useState, useEffect } from "react";
import {
  fetchOpportunityById,
  fetchProfile,
  joinOpportunity,
  leaveOpportunity,
  completeOpportunity,
  toggleSaveOpportunity,
} from "../api/auth";
import type { Opportunity } from "../api/auth";
import { getUser, getToken } from "../api/api";
import { getRouteParams, navigate } from "../navigation";
import {
  formatCategoryLabel,
  getCategoryColor,
  getUrgencyMeta,
  hasValidCoordinates,
} from "../utils/taskHelpers";
import "../css/taskdetail.css";

const BackIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>;
const ShareIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></svg>;
const HeartIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;
const HeartIconSolid = () => <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;
const PinIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>;
const CalendarIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>;
const ClockIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>;
const PeopleIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>;
const CheckCircleIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;
const AwardIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></svg>;
const NavigationIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>;

function readInitialTask(): Opportunity | null {
  try {
    const idFromUrl = getRouteParams().get("id");
    const raw = sessionStorage.getItem("selectedTask");
    if (!raw) return null;
    const cached = JSON.parse(raw) as Opportunity;
    if (!idFromUrl || cached._id === idFromUrl) return cached;
    return null;
  } catch {
    return null;
  }
}

export default function TaskDetailPage() {
  const [task, setTask] = useState<Opportunity | null>(readInitialTask);
  const [currentUserId, setCurrentUserId] = useState<string>(getUser()?.id || "");
  const [loading, setLoading] = useState(() => !readInitialTask());
  const [actionLoading, setActionLoading] = useState(false);
  const [hoursInput, setHoursInput] = useState(2);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const idFromUrl = getRouteParams().get("id");
    const cached = readInitialTask();
    const targetId = idFromUrl || cached?._id;

    if (!targetId) {
      navigate("tasks");
      return;
    }

    let cancelled = false;
    const tasks: Promise<unknown>[] = [
      fetchOpportunityById(targetId).then((fresh) => {
        if (!cancelled) {
          setTask(fresh);
          sessionStorage.setItem("selectedTask", JSON.stringify(fresh));
        }
      }),
    ];

    if (getToken() && !getUser()?.id) {
      tasks.push(
        fetchProfile()
          .then((p) => {
            if (!cancelled) setCurrentUserId(p._id);
          })
          .catch(() => {})
      );
    }

    Promise.all(tasks)
      .catch((err) => {
        if (!cancelled && !cached) {
          setFeedback({
            type: "error",
            text: err instanceof Error ? err.message : "Could not load task details.",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading && !task) {
    return (
      <div className="td-page" style={{ display: "grid", placeItems: "center", minHeight: "100vh" }}>
        <div role="status" style={{ textAlign: "center", color: "#64748b" }}>
          <div className="ds-spinner" />
          <p>Loading task details…</p>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="td-page" style={{ padding: "40px", textAlign: "center" }}>
        <p style={{ color: "#991b1b" }}>{feedback?.text || "Task not found."}</p>
        <button type="button" className="td-back-btn" style={{ margin: "16px auto" }} onClick={() => navigate("tasks")}>
          <BackIcon /> Back to Tasks
        </button>
      </div>
    );
  }

  const participants = task.participants || [];
  const savedBy = task.savedBy || [];
  const completedBy = task.completedBy || [];

  const isJoined = Boolean(currentUserId && participants.includes(currentUserId));
  const isSaved = Boolean(currentUserId && savedBy.includes(currentUserId));
  const isCompleted = Boolean(
    currentUserId && completedBy.some((entry) => entry.userId === currentUserId)
  );

  const totalSpots = task.requirements?.peopleNeeded || 1;
  const joinedCount = participants.length;
  const spotsLeft = Math.max(0, totalSpots - joinedCount);
  const progressPercent = Math.min(100, Math.round((joinedCount / totalSpots) * 100));

  const urgMeta = getUrgencyMeta(task.urgency);
  const dateStr = task.createdAt
    ? new Date(task.createdAt).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Recently posted";
  const shortDate = task.schedule?.startTime
    ? new Date(task.schedule.startTime).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : task.createdAt
      ? new Date(task.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : "Flexible";

  const expiresStr = task.expiresAt
    ? new Date(task.expiresAt).toLocaleDateString("en-US")
    : "No expiry";

  const isFlexible = task.schedule?.isFlexible ? "Flexible Schedule" : "Fixed Schedule";
  const orgName = task.sourceDetails?.name || "Community Organizer";
  const orgUrl = task.sourceDetails?.url;
  const contactEmail = task.contact?.email;
  const contactPhone = task.contact?.phone;
  const resourcesNeeded = task.requirements?.resourcesNeeded || [];
  const skillsRequired = task.requirements?.skillsRequired || [];
  const peopleAffected = task.impact?.peopleAffected ?? 0;
  const severityScore = task.impact?.severityScore ?? 0;

  const validMap = hasValidCoordinates(task.location?.coordinates);
  const lat = validMap ? task.location!.coordinates![1] : undefined;
  const lng = validMap ? task.location!.coordinates![0] : undefined;

  async function handleJoinToggle() {
    if (!task) return;
    if (!getToken()) {
      navigate("login");
      return;
    }
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = isJoined
        ? await leaveOpportunity(task._id)
        : await joinOpportunity(task._id);
      setTask(res.opportunity);
      sessionStorage.setItem("selectedTask", JSON.stringify(res.opportunity));
      setFeedback({
        type: "success",
        text: isJoined
          ? "You have left this task."
          : "You're in! Thank you for volunteering for this opportunity.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update participation.",
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleComplete() {
    if (!task) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await completeOpportunity(task._id, hoursInput);
      setTask(res.opportunity);
      sessionStorage.setItem("selectedTask", JSON.stringify(res.opportunity));
      setFeedback({
        type: "success",
        text: `Marked complete! You earned +${res.credited.peopleHelped} people helped and +${res.credited.hoursContributed}h toward your impact score.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not mark task complete.",
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSaveToggle() {
    if (!task) return;
    if (!getToken()) {
      navigate("login");
      return;
    }
    try {
      const res = await toggleSaveOpportunity(task._id);
      setTask((prev) => {
        if (!prev) return prev;
        const current = prev.savedBy || [];
        const nextSaved = res.saved
          ? Array.from(new Set([...current, currentUserId]))
          : current.filter((id) => id !== currentUserId);
        return { ...prev, savedBy: nextSaved };
      });
      setFeedback({
        type: "success",
        text: res.saved ? "Saved to your bookmarks." : "Removed from saved tasks.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save task.",
      });
    }
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}${window.location.pathname}#task-detail?id=${encodeURIComponent(
      task!._id
    )}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: task!.title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setFeedback({ type: "success", text: "Task link copied to clipboard!" });
    } catch {
      setFeedback({ type: "error", text: "Could not copy link automatically." });
    }
  }

  return (
    <div className="td-page">
      <header className="td-header">
        <button type="button" className="td-back-btn" onClick={() => navigate("tasks")}>
          <BackIcon /> Back to Tasks
        </button>
        <div className="td-header-actions">
          <button
            type="button"
            className="td-icon-btn"
            aria-label="Share task"
            onClick={handleShare}
            title="Share"
          >
            <ShareIcon />
          </button>
          <button
            type="button"
            className="td-icon-btn"
            aria-label={isSaved ? "Remove bookmark" : "Bookmark task"}
            aria-pressed={isSaved}
            onClick={handleSaveToggle}
            style={{ color: isSaved ? "#ef4444" : undefined }}
            title={isSaved ? "Saved" : "Save task"}
          >
            {isSaved ? <HeartIconSolid /> : <HeartIcon />}
          </button>
        </div>
      </header>

      <div className="td-hero">
        <div className="td-tags">
          <span className={`td-tag urgency-${urgMeta.color}`}>
            <span className="td-dot" /> {urgMeta.label} Priority
          </span>
          <span className={`ds-tag ${getCategoryColor(task.category)}`} style={{ padding: "6px 12px", fontSize: "13px" }}>
            {formatCategoryLabel(task.category)}
          </span>
          {isCompleted && (
            <span className="td-tag urgency-green">Completed by you</span>
          )}
        </div>

        <h1 className="td-title">{task.title}</h1>

        <div className="td-quick-info">
          <div className="td-info-block blue-bg">
            <div className="td-info-icon"><PinIcon /></div>
            <div className="td-info-text">
              <span className="td-info-label">Location</span>
              <span className="td-info-val">{task.location?.city || task.location?.address || "Flexible"}</span>
            </div>
          </div>
          <div className="td-info-block purple-bg">
            <div className="td-info-icon"><CalendarIcon /></div>
            <div className="td-info-text">
              <span className="td-info-label">Date</span>
              <span className="td-info-val">{shortDate}</span>
            </div>
          </div>
          <div className="td-info-block green-bg">
            <div className="td-info-icon"><ClockIcon /></div>
            <div className="td-info-text">
              <span className="td-info-label">Schedule</span>
              <span className="td-info-val">{task.duration || isFlexible}</span>
            </div>
          </div>
          <div className="td-info-block orange-bg">
            <div className="td-info-icon"><PeopleIcon /></div>
            <div className="td-info-text">
              <span className="td-info-label">Spots Left</span>
              <span className="td-info-val">
                {spotsLeft} of {totalSpots}
              </span>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          style={{
            maxWidth: "1200px",
            margin: "20px auto 0",
            padding: "14px 20px",
            borderRadius: "10px",
            background: feedback.type === "success" ? "#dcfce7" : "#fee2e2",
            color: feedback.type === "success" ? "#166534" : "#991b1b",
            fontWeight: 500,
            fontSize: "14px",
          }}
        >
          {feedback.text}
        </div>
      )}

      <div className="td-content">
        <div className="td-left-col">
          <div className="td-card">
            <h2>About This Task</h2>
            <p className="td-desc">{task.description}</p>
          </div>

          <div className="td-card">
            <h2><CalendarIcon /> Schedule</h2>
            <div className="td-schedule-list">
              <div className="td-schedule-item">
                <span className="td-sched-label">Schedule Type</span>
                <span className="td-sched-val">{isFlexible}</span>
              </div>
              {task.duration && (
                <div className="td-schedule-item">
                  <span className="td-sched-label">Duration</span>
                  <span className="td-sched-val">{task.duration}</span>
                </div>
              )}
              <div className="td-schedule-item">
                <span className="td-sched-label">Posted On</span>
                <span className="td-sched-val">{dateStr}</span>
              </div>
              <div className="td-schedule-item">
                <span className="td-sched-label">Active Until</span>
                <span className="td-sched-val">{expiresStr}</span>
              </div>
            </div>
          </div>

          <div className="td-card">
            <h2><AwardIcon /> Skills &amp; Resources</h2>
            {skillsRequired.length > 0 ? (
              <div className="td-skills">
                {skillsRequired.map((skill, idx) => (
                  <span key={idx} className="td-skill-pill required">{skill}</span>
                ))}
              </div>
            ) : (
              <p className="td-desc">No specialized skills required — all volunteers welcome.</p>
            )}
            {resourcesNeeded.length > 0 && (
              <>
                <h3 style={{ fontSize: "14px", margin: "16px 0 8px", color: "#334155" }}>
                  What to Bring
                </h3>
                <ul className="td-bullet-list">
                  {resourcesNeeded.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="td-impact-card">
            <h2>Expected Impact</h2>
            <div className="td-impact-stats">
              <div className="td-stat-box">
                <span className="td-stat-num">{peopleAffected.toLocaleString()}</span>
                <span className="td-stat-label">People Affected</span>
              </div>
              <div className="td-stat-box">
                <span className="td-stat-num">{severityScore || "-"}</span>
                <span className="td-stat-label">Severity Score / 100</span>
              </div>
            </div>
          </div>
        </div>

        <div className="td-right-col">
          <div className="td-card">
            <div className="td-volunteers-header">
              <span className="td-vol-label">Volunteers Joined</span>
              <span className="td-vol-count">
                {joinedCount} / {totalSpots}
              </span>
            </div>
            <div className="td-progress-bar" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
              <div className="td-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="td-remaining-alert">
              <CheckCircleIcon />
              {spotsLeft > 0 ? `${spotsLeft} spots remaining` : "All volunteer spots filled"}
            </div>

            <button
              type="button"
              className="td-join-btn"
              disabled={actionLoading || (!isJoined && spotsLeft === 0)}
              onClick={handleJoinToggle}
              style={
                isJoined
                  ? { background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" }
                  : undefined
              }
            >
              {isJoined ? (
                <>Leave Task</>
              ) : (
                <>
                  <HeartIconSolid /> {actionLoading ? "Updating…" : "Join This Task"}
                </>
              )}
            </button>

            {isJoined && !isCompleted && (
              <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid #f1f5f9" }}>
                <label htmlFor="td-hours" style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "8px" }}>
                  Finished helping? Log hours contributed:
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    id="td-hours"
                    type="number"
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={hoursInput}
                    onChange={(e) => setHoursInput(Number(e.target.value))}
                    style={{
                      width: "84px",
                      padding: "9px 10px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      fontSize: "14px",
                    }}
                  />
                  <button
                    type="button"
                    className="td-join-btn"
                    style={{ flex: 1, padding: "9px 12px", fontSize: "14px" }}
                    disabled={actionLoading}
                    onClick={handleComplete}
                  >
                    Mark Completed
                  </button>
                </div>
              </div>
            )}

            {isCompleted && (
              <p style={{ marginTop: "12px", fontSize: "13px", color: "#15803d", fontWeight: 600, textAlign: "center" }}>
                ✓ Impact recorded on your profile!
              </p>
            )}
          </div>

          <div className="td-card">
            <h2 className="td-loc-title"><PinIcon /> Location</h2>

            {validMap && lat !== undefined && lng !== undefined ? (
              <iframe
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.04}%2C${lat - 0.04}%2C${lng + 0.04}%2C${lat + 0.04}&layer=mapnik&marker=${lat}%2C${lng}`}
                width="100%"
                height="160"
                style={{ borderRadius: "8px", marginBottom: "16px", border: "1px solid #e2e8f0" }}
                title="Task location map"
              />
            ) : (
              <div className="td-map-placeholder" style={{ background: "#f1f5f9", color: "#64748b", fontSize: "13px" }}>
                Map coordinates unavailable
              </div>
            )}

            <div className="td-address-block">
              <strong>{task.location?.city || task.location?.address?.split(",")[0] || "Flexible Location"}</strong>
              <p>{task.location?.address || "Exact address will be shared by the organizer."}</p>
            </div>

            {validMap && lat !== undefined && lng !== undefined && (
              <button
                type="button"
                className="td-directions-btn"
                onClick={() =>
                  window.open(
                    `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
              >
                <NavigationIcon /> Get Directions
              </button>
            )}
          </div>

          <div className="td-card">
            <h2>Organized By</h2>
            <div className="td-org-header">
              <div className="td-org-avatar">
                {orgName.slice(0, 2).toUpperCase()}
              </div>
              <div className="td-org-info">
                <strong>{orgName}</strong>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Source: {task.sourceType ? formatCategoryLabel(task.sourceType) : "Community"}
                </span>
              </div>
            </div>
            <div className="td-contact-links">
              {contactPhone && <div>📞 {contactPhone}</div>}
              {contactEmail && (
                <a href={`mailto:${contactEmail}`}>✉️ {contactEmail}</a>
              )}
              {orgUrl && (
                <a href={orgUrl} target="_blank" rel="noopener noreferrer">
                  🌐 View Original Source
                </a>
              )}
              {!contactPhone && !contactEmail && !orgUrl && (
                <div style={{ color: "#64748b", fontSize: "13px" }}>
                  No direct contact details listed.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
