import { useState, useEffect } from "react";
import { fetchProfile, fetchRecommendations, fetchLeaderboard, logout } from "../api/auth";
import type { ProfileData, Opportunity, LeaderboardEntry } from "../api/auth";
import { getToken, isAuthFailure } from "../api/api";
import { navigate } from "../navigation";
import AppShell from "../components/AppShell";
import { getDisplayName, openTaskDetail } from "../utils/taskHelpers";
import "../css/profile.css";

const CrownIconRank = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="2 15 2 2 7 6 12 2 17 6 22 2 22 15 2 15" />
    <line x1="2" y1="19" x2="22" y2="19" />
  </svg>
);
const PeopleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
  </svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
const RibbonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="6" />
    <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
  </svg>
);
const TargetIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);
const TrophyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 21h8" />
    <path d="M12 17v4" />
    <path d="M7 4h10" />
    <path d="M17 4v8a5 5 0 0 1-10 0V4" />
    <path d="M4 4h3v8H4z" />
    <path d="M17 4h3v8h-3z" />
  </svg>
);
const HeartSolidIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);
const StarSolidIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
const LightningIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);
const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [recs, setRecs] = useState<Opportunity[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      navigate("login");
      return;
    }

    let cancelled = false;
    Promise.all([
      fetchProfile(),
      fetchRecommendations(6).catch(() => []),
      fetchLeaderboard().catch(() => []),
    ])
      .then(([prof, recsResp, leadResp]) => {
        if (cancelled) return;
        setProfile(prof);
        setRecs(recsResp || []);
        setLeaderboard(leadResp || []);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isAuthFailure(err)) {
          logout();
          navigate("login");
        } else {
          setError(err instanceof Error ? err.message : "Failed to load profile.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = profile?.stats || { peopleHelped: 0, hoursContributed: 0, tasksCompleted: 0 };
  const goals = {
    people: { current: stats.peopleHelped || 0, target: 50 },
    hours: { current: stats.hoursContributed || 0, target: 20 },
    tasks: { current: stats.tasksCompleted || 0, target: 10 },
  };
  const getPercent = (curr: number, tar: number) => Math.min(100, Math.round((curr / tar) * 100));

  const achievements = profile
    ? [
        {
          label: "First Timer",
          desc: "Complete 1 task",
          unlocked: stats.tasksCompleted >= 1,
          color: "blue",
        },
        {
          label: "Team Player",
          desc: "Join an opportunity",
          unlocked: (profile.activitySummary?.joinedCount || 0) >= 1 || stats.tasksCompleted >= 1,
          color: "purple",
        },
        {
          label: "Time Champion",
          desc: "Log 10+ hours",
          unlocked: stats.hoursContributed >= 10,
          color: "green",
        },
        {
          label: "Impact Maker",
          desc: "Help 25+ people",
          unlocked: stats.peopleHelped >= 25,
          color: "red",
        },
        {
          label: "Reporter",
          desc: "Submit a crisis report",
          unlocked: (profile.activitySummary?.reportedCount || 0) >= 1,
          color: "orange",
        },
        {
          label: "Consistency",
          desc: "Complete 5+ tasks",
          unlocked: stats.tasksCompleted >= 5,
          color: "purple",
        },
      ]
    : [];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const userRank = profile?.activitySummary?.rank ?? "-";
  const remainingPeople = Math.max(0, goals.people.target - goals.people.current);

  return (
    <AppShell
      activeRoute="profile"
      title="Your Impact"
      subtitle={
        profile
          ? `${getDisplayName(profile.email, profile.name)} · ${
              profile.location?.address || "Location not set"
            } · ${profile.availability || "Flexible"}`
          : "Track your volunteer journey"
      }
      headerExtra={
        <button
          type="button"
          className="ds-card-btn secondary"
          style={{ width: "auto", padding: "8px 16px" }}
          onClick={() => navigate("profile-edit")}
        >
          Edit Profile
        </button>
      }
    >
      <div className="prof-content-wrapper">
        {loading ? (
          <div className="ds-state-box" role="status">
            <div className="ds-spinner" />
            <p>Loading your impact profile…</p>
          </div>
        ) : error || !profile ? (
          <div className="ds-state-box error" role="alert">
            <p>{error || "Unable to load profile."}</p>
          </div>
        ) : (
          <>
            <div className="prof-top-banner">
              <div>
                <span className="prof-score-label">Total Impact Score</span>
                <strong className="prof-score-val">{profile.rankingScore || 0} pts</strong>
              </div>
              <div className="prof-rank-badge">
                <CrownIconRank />
                <div>
                  <div className="prof-rank-label">Community Rank</div>
                  <div className="prof-rank-val">#{userRank}</div>
                </div>
              </div>
            </div>

            <div className="prof-stats-grid">
              <div className="prof-stat-card blue">
                <div className="prof-stat-top">
                  <div className="prof-stat-icon"><PeopleIcon /></div>
                  <div className="prof-stat-trend">{getPercent(goals.people.current, goals.people.target)}% of goal</div>
                </div>
                <div className="prof-stat-val">{stats.peopleHelped}</div>
                <div className="prof-stat-label">People Helped</div>
              </div>

              <div className="prof-stat-card green">
                <div className="prof-stat-top">
                  <div className="prof-stat-icon"><ClockIcon /></div>
                  <div className="prof-stat-trend">{getPercent(goals.hours.current, goals.hours.target)}% of goal</div>
                </div>
                <div className="prof-stat-val">{stats.hoursContributed}</div>
                <div className="prof-stat-label">Hours Contributed</div>
              </div>

              <div className="prof-stat-card purple">
                <div className="prof-stat-top">
                  <div className="prof-stat-icon"><RibbonIcon /></div>
                  <div className="prof-stat-trend">{getPercent(goals.tasks.current, goals.tasks.target)}% of goal</div>
                </div>
                <div className="prof-stat-val">{stats.tasksCompleted}</div>
                <div className="prof-stat-label">Tasks Completed</div>
              </div>
            </div>

            <div className="prof-main-layout">
              <div className="prof-left-col">
                <div className="prof-card">
                  <h2 className="prof-card-title"><TargetIcon /> Progress Towards Goals</h2>
                  {[
                    { label: "People Helped", ...goals.people, cls: "pg-blue" },
                    { label: "Hours Contributed", ...goals.hours, cls: "pg-green" },
                    { label: "Tasks Completed", ...goals.tasks, cls: "pg-purple" },
                  ].map((g) => (
                    <div className="prof-goal-item" key={g.label}>
                      <div className="prof-goal-header">
                        <span>{g.label}</span>
                        <strong>{g.current} / {g.target}</strong>
                      </div>
                      <div className="prof-pg-track" role="progressbar" aria-valuenow={getPercent(g.current, g.target)} aria-valuemin={0} aria-valuemax={100}>
                        <div className={`prof-pg-fill ${g.cls}`} style={{ width: `${getPercent(g.current, g.target)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="prof-card">
                  <h2 className="prof-card-title"><TrophyIcon /> Leaderboard Standings</h2>
                  {leaderboard.length > 0 ? (
                    <div className="prof-chart-area">
                      <div className="prof-chart-bars">
                        {leaderboard.slice(0, 5).map((entry) => {
                          const maxScore = Math.max(1, ...leaderboard.slice(0, 5).map((u) => u.rankingScore || 0));
                          const h = Math.max(12, Math.round(((entry.rankingScore || 0) / maxScore) * 100));
                          const label = getDisplayName(entry.email, entry.name).split(" ")[0];
                          const isMe = entry._id === profile._id || entry.email === profile.email;
                          return (
                            <div className="prof-bar-col" key={entry._id}>
                              <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                                {entry.rankingScore || 0}
                              </span>
                              <div
                                className="prof-bar"
                                style={{
                                  height: `${h}%`,
                                  background: isMe ? "#16a34a" : undefined,
                                }}
                                title={`${label}: ${entry.rankingScore || 0} pts`}
                              />
                              <span className="prof-bar-label" style={{ fontSize: "12px", fontWeight: isMe ? 700 : 500 }}>
                                {isMe ? "You" : label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p style={{ color: "#64748b", fontSize: "14px" }}>
                      Complete tasks to appear on the community leaderboard.
                    </p>
                  )}
                </div>

                <div className="prof-card">
                  <h2 className="prof-card-title">Your Skills &amp; Interests</h2>
                  <p style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", marginBottom: "8px", textTransform: "uppercase" }}>Skills</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
                    {profile.skills?.length ? (
                      profile.skills.map((skill) => (
                        <span key={skill} style={{ background: "#e0e7ff", color: "#3730a3", padding: "6px 12px", borderRadius: "999px", fontSize: "13px", fontWeight: 500 }}>
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "13px" }}>No skills added yet.</span>
                    )}
                  </div>
                  <p style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", marginBottom: "8px", textTransform: "uppercase" }}>Interests</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {profile.interests?.length ? (
                      profile.interests.map((interest) => (
                        <span key={interest} style={{ background: "#ffedd5", color: "#9a3412", padding: "6px 12px", borderRadius: "999px", fontSize: "13px", fontWeight: 500 }}>
                          {interest}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "13px" }}>No interests added yet.</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="prof-right-col">
                <div className="prof-card">
                  <h2 className="prof-card-title"><TrophyIcon /> Achievements</h2>
                  <div className="prof-ach-grid">
                    {achievements.map((ach) => (
                      <div
                        key={ach.label}
                        className={`prof-ach-badge ${ach.unlocked ? ach.color : "gray"}`}
                        title={ach.desc}
                      >
                        <div className="badge-icon">
                          {ach.unlocked ? <StarSolidIcon /> : <HeartSolidIcon />}
                        </div>
                        <span>{ach.label}</span>
                        <small style={{ fontSize: "11px", opacity: 0.85 }}>{ach.desc}</small>
                      </div>
                    ))}
                  </div>
                  <div className="prof-ach-footer">
                    {unlockedCount} of {achievements.length} unlocked
                  </div>
                </div>

                <div className="prof-card">
                  <h2 className="prof-card-title"><CalendarIcon /> Recommended For You</h2>
                  <div className="prof-recent-list">
                    {recs.length > 0 ? (
                      recs.slice(0, 4).map((task) => (
                        <div className="prof-recent-item" key={task._id}>
                          <div className="prof-recent-top">
                            <h4>{task.title}</h4>
                            <span className={`prof-tag ${task.urgency === "high" ? "red-tag" : "yellow-tag"}`}>
                              {task.matchPercent ? `${task.matchPercent}%` : task.urgency}
                            </span>
                          </div>
                          <span className="prof-recent-time">{task.location?.address || "Flexible"}</span>
                          <button
                            type="button"
                            className="ds-card-btn secondary"
                            style={{ marginTop: "8px", padding: "8px" }}
                            onClick={() => openTaskDetail(task)}
                          >
                            View Task
                          </button>
                        </div>
                      ))
                    ) : (
                      <p style={{ color: "#64748b", fontSize: "14px" }}>
                        No recommendations available right now.
                      </p>
                    )}
                  </div>
                </div>

                <div className="prof-motivate-card">
                  <div className="motivate-icon"><LightningIcon /></div>
                  <div className="motivate-content">
                    <h3>{remainingPeople === 0 ? "Goal Reached!" : "Keep Going!"}</h3>
                    <p>
                      {remainingPeople === 0
                        ? "You achieved your target of helping 50 people."
                        : `Just ${remainingPeople} more ${remainingPeople === 1 ? "person" : "people"} to reach your 50-person goal.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ds-card-btn"
                    style={{ background: "rgba(255,255,255,0.22)", color: "#fff", marginTop: "12px" }}
                    onClick={() => navigate("tasks")}
                  >
                    Find Next Task
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
