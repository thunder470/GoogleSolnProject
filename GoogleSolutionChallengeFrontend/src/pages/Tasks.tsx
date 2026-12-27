import { useState, useEffect, useMemo, useCallback } from "react";
import { fetchOpportunities, fetchMyTasks, logout } from "../api/auth";
import type { Opportunity, MyTasksResponse } from "../api/auth";
import { getToken, isAuthFailure } from "../api/api";
import { navigate } from "../navigation";
import AppShell from "../components/AppShell";
import {
  getCategoryColor,
  formatCategoryLabel,
  getUrgencyMeta,
  formatScheduleDate,
  hasValidCoordinates,
  haversineKm,
  openTaskDetail,
  CATEGORY_OPTIONS,
} from "../utils/taskHelpers";
import "../css/tasks.css";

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
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const ListIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <line x1="3" y1="6" x2="3.01" y2="6" />
    <line x1="3" y1="12" x2="3.01" y2="12" />
    <line x1="3" y1="18" x2="3.01" y2="18" />
  </svg>
);
const MapIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
    <line x1="8" y1="2" x2="8" y2="18" />
    <line x1="16" y1="6" x2="16" y2="22" />
  </svg>
);
const TargetIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const CategoryIcon = ({ category }: { category: string }) => {
  const c = (category || "").toLowerCase();
  if (c.includes("medical")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#be185d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
    );
  }
  if (c.includes("food")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
        <path d="M7 2v20" />
        <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
      </svg>
    );
  }
  if (c.includes("education")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#7e22ce" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
      </svg>
    );
  }
  if (c.includes("environment")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#15803d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true">
      <path d="M10 2h4" />
      <path d="M12 14v4" />
      <path d="M6 10c0-3.3 2.7-6 6-6s6 2.7 6 6v4H6v-4z" />
    </svg>
  );
};

type TaskTab = "discover" | "joined" | "saved" | "reported";

export default function TasksPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [myTasks, setMyTasks] = useState<MyTasksResponse | null>(null);
  const [activeTab, setActiveTab] = useState<TaskTab>("discover");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  // Filter states
  const [search, setSearch] = useState("");
  const [distanceVal, setDistanceVal] = useState(2500);
  const [catFilter, setCatFilter] = useState("all");
  const [urgencyFilter, setUrgencyFilter] = useState("all");

  // Geolocation states
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationName, setLocationName] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [selectedMapTaskId, setSelectedMapTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      navigate("login");
      return;
    }

    let cancelled = false;
    Promise.all([
      fetchOpportunities({ limit: 100 }),
      fetchMyTasks().catch(() => null),
    ])
      .then(([opps, mine]) => {
        if (cancelled) return;
        setOpportunities(opps?.items || []);
        setMyTasks(mine);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isAuthFailure(err)) {
          logout();
          navigate("login");
        } else {
          setError(err instanceof Error ? err.message : "Failed to load opportunities.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleAutoDetect() {
    setLocationMsg("");
    if (!navigator.geolocation) {
      setLocationMsg("Geolocation is not supported by your browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIsLocating(false);

        fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
        )
          .then((res) => res.json())
          .then((data) => {
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.village ||
              data.address?.county;
            const state = data.address?.state;
            if (city && state) setLocationName(`${city}, ${state}`);
            else if (city) setLocationName(city);
            else if (data.display_name) setLocationName(String(data.display_name).split(",")[0]);
          })
          .catch(() => setLocationName("Current GPS Location"));
      },
      () => {
        setIsLocating(false);
        setLocationMsg("Location permission denied. Showing all tasks regardless of distance.");
      }
    );
  }

  const computeDistanceKm = useCallback(
    (opp: Opportunity): number | null => {
      if (!userLocation || !hasValidCoordinates(opp.location?.coordinates)) {
        return null;
      }
      const [lng, lat] = opp.location!.coordinates!;
      return haversineKm(userLocation.lat, userLocation.lng, lat, lng);
    },
    [userLocation]
  );

  const sourceList = useMemo(() => {
    if (activeTab === "joined") return myTasks?.joined || [];
    if (activeTab === "saved") return myTasks?.saved || [];
    if (activeTab === "reported") return myTasks?.reported || [];
    return opportunities;
  }, [activeTab, opportunities, myTasks]);

  const filteredTasks = useMemo(() => {
    const s = search.trim().toLowerCase();

    return sourceList
      .filter((opp) => {
        if (
          s &&
          !opp.title.toLowerCase().includes(s) &&
          !opp.description.toLowerCase().includes(s) &&
          !(opp.location?.address || "").toLowerCase().includes(s) &&
          !(opp.sourceDetails?.name || "").toLowerCase().includes(s)
        ) {
          return false;
        }

        if (catFilter !== "all" && (opp.category || "").toLowerCase() !== catFilter) {
          return false;
        }

        if (urgencyFilter !== "all" && (opp.urgency || "").toLowerCase() !== urgencyFilter) {
          return false;
        }

        // Only filter by distance when user GPS is enabled AND task has real coordinates.
        if (userLocation) {
          const dist = computeDistanceKm(opp);
          if (dist !== null && dist > distanceVal) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (userLocation) {
          const dA = computeDistanceKm(a) ?? Number.POSITIVE_INFINITY;
          const dB = computeDistanceKm(b) ?? Number.POSITIVE_INFINITY;
          if (dA !== dB) return dA - dB;
        }
        return 0;
      });
  }, [sourceList, search, catFilter, urgencyFilter, distanceVal, userLocation, computeDistanceKm]);

  const mappableTasks = useMemo(
    () => filteredTasks.filter((t) => hasValidCoordinates(t.location?.coordinates)),
    [filteredTasks]
  );

  const activeMapTask = useMemo(() => {
    if (selectedMapTaskId) {
      const found = mappableTasks.find((t) => t._id === selectedMapTaskId);
      if (found) return found;
    }
    return mappableTasks[0] || null;
  }, [mappableTasks, selectedMapTaskId]);

  const mapIframeSrc = useMemo(() => {
    if (activeMapTask?.location?.coordinates) {
      const [lng, lat] = activeMapTask.location.coordinates;
      return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.15}%2C${lat - 0.15}%2C${lng + 0.15}%2C${lat + 0.15}&layer=mapnik&marker=${lat}%2C${lng}`;
    }
    if (userLocation) {
      const { lat, lng } = userLocation;
      return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.25}%2C${lat - 0.25}%2C${lng + 0.25}%2C${lat + 0.25}&layer=mapnik&marker=${lat}%2C${lng}`;
    }
    // Default overview centered on India
    return `https://www.openstreetmap.org/export/embed.html?bbox=68.0%2C7.0%2C97.0%2C35.0&layer=mapnik`;
  }, [activeMapTask, userLocation]);

  function resetFilters() {
    setSearch("");
    setCatFilter("all");
    setUrgencyFilter("all");
    setDistanceVal(2500);
  }

  return (
    <AppShell
      activeRoute="tasks"
      title="Discover Tasks"
      subtitle={`${filteredTasks.length} ${filteredTasks.length === 1 ? "opportunity" : "opportunities"}${
        locationName ? ` · Near ${locationName}` : ""
      }`}
      headerExtra={
        <div className="tk-view-toggles" role="group" aria-label="View mode">
          <button
            type="button"
            className={`tk-toggle-btn ${viewMode === "list" ? "active" : ""}`}
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
          >
            <ListIcon /> List
          </button>
          <button
            type="button"
            className={`tk-toggle-btn ${viewMode === "map" ? "active" : ""}`}
            aria-pressed={viewMode === "map"}
            onClick={() => setViewMode("map")}
          >
            <MapIcon /> Map
          </button>
        </div>
      }
    >
      <div className="tk-container">
        {/* Tabs + GPS Button */}
        <div className="tk-tabs-row">
          <div className="tk-tabs" role="tablist" aria-label="Task collections">
            {(
              [
                ["discover", `All Open (${opportunities.length})`],
                ["joined", `Joined (${myTasks?.joined.length ?? 0})`],
                ["saved", `Saved (${myTasks?.saved.length ?? 0})`],
                ["reported", `My Reports (${myTasks?.reported.length ?? 0})`],
              ] as Array<[TaskTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                className={`tk-tab ${activeTab === key ? "active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`tk-gps-btn ${userLocation ? "active" : ""}`}
            onClick={handleAutoDetect}
            disabled={isLocating}
          >
            <TargetIcon />
            {isLocating ? "Locating…" : userLocation ? "Using GPS" : "Use My Location"}
          </button>
        </div>

        {locationMsg && (
          <div className="tk-inline-notice" role="status">
            {locationMsg}
          </div>
        )}

        <search className="tk-search-wrapper">
          <SearchIcon />
          <label htmlFor="tk-search" className="visually-hidden">
            Search tasks by title, organization, or location
          </label>
          <input
            id="tk-search"
            type="search"
            className="tk-search-input"
            placeholder="Search by task name, organization, or location…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
          />
        </search>

        <div className="tk-layout">
          {/* Filters Sidebar */}
          <aside className="tk-filters" aria-label="Task filters">
            <div className="tk-filter-head">
              <h3>Filters</h3>
              <button type="button" className="tk-reset-btn" onClick={resetFilters}>
                Reset
              </button>
            </div>

            <div className="tk-filter-group">
              <h4>Distance Radius</h4>
              {userLocation ? (
                <>
                  <div className="tk-range-labels">
                    <span>Within radius:</span>
                    <span className="active-val">{distanceVal.toLocaleString()} km</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Maximum distance in kilometers"
                    min={10}
                    max={5000}
                    step={50}
                    className="tk-range-slider"
                    value={distanceVal}
                    onChange={(e) => setDistanceVal(Number(e.target.value))}
                  />
                  <div className="tk-range-limits">
                    <span>10 km</span>
                    <span>5,000 km</span>
                  </div>
                </>
              ) : (
                <p className="tk-filter-hint">
                  Enable <strong>Use My Location</strong> to sort and filter by real GPS distance.
                </p>
              )}
            </div>

            <fieldset className="tk-filter-group tk-fieldset">
              <legend>Category</legend>
              <div className="tk-radio-list">
                <label className="tk-radio-label">
                  <input
                    type="radio"
                    className="tk-radio-input"
                    name="catFilter"
                    checked={catFilter === "all"}
                    onChange={() => setCatFilter("all")}
                  />
                  <span className="tk-radio-text">All Categories</span>
                </label>
                {CATEGORY_OPTIONS.map((cat) => (
                  <label key={cat.value} className="tk-radio-label">
                    <input
                      type="radio"
                      className="tk-radio-input"
                      name="catFilter"
                      checked={catFilter === cat.value}
                      onChange={() => setCatFilter(cat.value)}
                    />
                    <span className="tk-radio-text">{cat.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="tk-filter-group tk-fieldset">
              <legend>Urgency Level</legend>
              <div className="tk-radio-list">
                {[
                  { value: "all", label: "All Levels", cls: "" },
                  { value: "high", label: "High / Critical", cls: "red" },
                  { value: "medium", label: "Medium", cls: "orange" },
                  { value: "low", label: "Low", cls: "green" },
                ].map((urg) => (
                  <label key={urg.value} className="tk-radio-label">
                    <input
                      type="radio"
                      className="tk-radio-input"
                      name="urgFilter"
                      checked={urgencyFilter === urg.value}
                      onChange={() => setUrgencyFilter(urg.value)}
                    />
                    <span className={`tk-radio-text ${urg.cls}`}>{urg.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </aside>

          {/* Results */}
          <div className="tk-results">
            {loading ? (
              <div className="ds-state-box" role="status">
                <div className="ds-spinner" />
                <p>Loading opportunities…</p>
              </div>
            ) : error ? (
              <div className="ds-state-box error" role="alert">
                <p>{error}</p>
              </div>
            ) : viewMode === "map" ? (
              <div className="tk-map-layout">
                <div className="tk-map-sidebar">
                  {mappableTasks.length > 0 ? (
                    mappableTasks.map((task) => {
                      const isSelected = activeMapTask?._id === task._id;
                      return (
                        <button
                          key={task._id}
                          type="button"
                          className={`tk-map-item ${isSelected ? "selected" : ""}`}
                          onClick={() => setSelectedMapTaskId(task._id)}
                        >
                          <strong>{task.title}</strong>
                          <span>{task.location?.address || task.location?.city}</span>
                          <span className="tk-map-item-meta">
                            {formatCategoryLabel(task.category)} · {getUrgencyMeta(task.urgency).label}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="tk-filter-hint" style={{ padding: "12px" }}>
                      No filtered tasks have map coordinates yet.
                    </div>
                  )}
                </div>
                <div className="tk-map-frame-wrap">
                  <iframe src={mapIframeSrc} title="Opportunities map" />
                  {activeMapTask && (
                    <div className="tk-map-selected-bar">
                      <div>
                        <strong>{activeMapTask.title}</strong>
                        <span>{activeMapTask.location?.address}</span>
                      </div>
                      <button
                        type="button"
                        className="tk-join-btn"
                        onClick={() => openTaskDetail(activeMapTask)}
                      >
                        Open Details
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : filteredTasks.length > 0 ? (
              filteredTasks.map((task) => {
                const spots = task.requirements?.peopleNeeded || 1;
                const joined = task.participants?.length || 0;
                const remaining = Math.max(0, spots - joined);
                const urgMeta = getUrgencyMeta(task.urgency);
                const distKm = computeDistanceKm(task);

                return (
                  <article key={task._id} className="tk-card ds-section-anim">
                    <div className="tk-card-top">
                      <div className="tk-card-header">
                        <div className="tk-card-icon">
                          <CategoryIcon category={task.category} />
                        </div>
                        <div className="tk-card-title">
                          <h3>{task.title}</h3>
                          <p>{task.sourceDetails?.name || "Community Organizer"}</p>
                        </div>
                      </div>
                      <span className={`tk-status-pill ${urgMeta.color}`}>
                        {urgMeta.label}
                      </span>
                    </div>

                    <p className="tk-card-desc">{task.description}</p>

                    <div className="tk-card-details">
                      <div className="tk-detail-item">
                        <PinIcon />
                        <span>
                          {task.location?.address || "Location flexible"}
                          {distKm !== null && (
                            <span style={{ opacity: 0.7 }}> · {distKm.toFixed(1)} km away</span>
                          )}
                        </span>
                      </div>
                      <div className="tk-detail-item">
                        <ClockIcon />
                        <span>{formatScheduleDate(task.schedule?.startTime)}</span>
                      </div>
                      <div className="tk-detail-item">
                        <PeopleIcon />
                        <span>{spots} volunteers needed</span>
                      </div>
                      <span className={`ds-tag ${getCategoryColor(task.category)}`} style={{ marginLeft: "auto" }}>
                        {formatCategoryLabel(task.category)}
                      </span>
                    </div>

                    <div className="tk-card-bottom">
                      <div className="tk-volunteers">
                        <span className="tk-volunteers-text">
                          {joined > 0 ? `${joined} joined` : "Be the first to join"}
                        </span>
                        <span className="tk-spots-pill">
                          {remaining > 0 ? `${remaining} spots left` : "Full"}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="tk-join-btn"
                        onClick={() => openTaskDetail(task)}
                      >
                        View Task
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                          <line x1="5" y1="12" x2="19" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      </button>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="tk-empty-state">
                <SearchIcon />
                <p className="tk-empty-title">No matching opportunities</p>
                <p>
                  {activeTab === "discover"
                    ? "Try adjusting your search or resetting the category and urgency filters."
                    : "You don't have any tasks in this section yet."}
                </p>
                {activeTab === "discover" && (
                  <button
                    type="button"
                    className="ds-card-btn secondary"
                    style={{ width: "auto", padding: "8px 18px", marginTop: "12px" }}
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
