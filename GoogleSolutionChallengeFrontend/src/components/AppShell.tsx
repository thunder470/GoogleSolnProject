import { useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  logout,
} from "../api/auth";
import type { AppNotification } from "../api/auth";
import { getToken, getUser } from "../api/api";
import { navigate } from "../navigation";
import { formatRelativeTime, getDisplayName } from "../utils/taskHelpers";
import "../css/dashboard.css";

interface AppShellProps {
  activeRoute: "dashboard" | "tasks" | "report" | "profile" | "profile-edit";
  title?: string;
  subtitle?: string;
  headerExtra?: ReactNode;
  children: ReactNode;
}

const HeartLogoIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const BellIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export default function AppShell({
  activeRoute,
  title,
  subtitle,
  headerExtra,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const actionsRef = useRef<HTMLDivElement>(null);
  const user = getUser();
  const displayName = getDisplayName(user?.email, user?.name);
  const avatarInitial = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    fetchNotifications()
      .then((res) => {
        if (!cancelled) {
          setNotifications(res.items || []);
          setUnreadCount(res.unreadCount || 0);
        }
      })
      .catch(() => {
        // Keep silent if notifications endpoint is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [activeRoute]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setMenuOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  async function handleNotificationClick(n: AppNotification) {
    if (!n.read) {
      markNotificationRead(n._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((item) => (item._id === n._id ? { ...item, read: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (n.data?.opportunityId) {
      setNotifOpen(false);
      navigate(`task-detail?id=${encodeURIComponent(n.data.opportunityId)}`);
    }
  }

  function handleLogout() {
    logout();
    navigate("login");
  }

  function goTo(route: string) {
    setMobileOpen(false);
    setMenuOpen(false);
    navigate(route);
  }

  const navItems: Array<{
    key: AppShellProps["activeRoute"];
    label: string;
    hash: string;
    icon: ReactNode;
  }> = [
    {
      key: "dashboard",
      label: "Dashboard",
      hash: "dashboard",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      key: "tasks",
      label: "Discover Tasks",
      hash: "tasks",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      ),
    },
    {
      key: "report",
      label: "Report Crisis",
      hash: "report",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11l18-5v12L3 14v-3z" />
          <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      ),
    },
    {
      key: "profile",
      label: "Impact & Profile",
      hash: "profile",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
  ];

  return (
    <div className="dashboard-root">
      {mobileOpen && (
        <div
          className="ds-overlay"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`ds-sidebar ${sidebarCollapsed ? "collapsed" : ""} ${
          mobileOpen ? "open" : ""
        }`}
        aria-label="Primary navigation"
      >
        <div className="ds-logo-row">
          <button
            type="button"
            className="ds-logo-btn"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <div className="ds-logo-icon">
              <HeartLogoIcon />
            </div>
            <span className="ds-logo-text">Smart Aid</span>
          </button>
          <button
            type="button"
            className="ds-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="ds-nav">
          {navItems.map((item) => {
            const isActive =
              activeRoute === item.key ||
              (activeRoute === "profile-edit" && item.key === "profile");
            return (
              <a
                key={item.key}
                href={`#${item.hash}`}
                className={`ds-nav-item ${isActive ? "active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goTo(item.hash);
                }}
              >
                {item.icon}
                <span className="ds-nav-item-text">{item.label}</span>
              </a>
            );
          })}

          <button
            type="button"
            className="ds-nav-item ds-nav-button"
            onClick={() => {
              setMobileOpen(false);
              setNotifOpen(true);
            }}
          >
            <BellIcon />
            <span className="ds-nav-item-text">Alerts</span>
            {unreadCount > 0 && (
              <span className="ds-badge" aria-label={`${unreadCount} unread alerts`}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </nav>

        <div className="ds-sidebar-footer">
          <button
            type="button"
            className="ds-nav-item ds-nav-button ds-logout-link"
            onClick={handleLogout}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="ds-nav-item-text">Sign out</span>
          </button>
        </div>
      </aside>

      <div className={`ds-main ${sidebarCollapsed ? "collapsed" : ""}`}>
        <header className="ds-header">
          <div className="ds-header-left">
            <button
              type="button"
              className="ds-mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon />
            </button>
            <div className="ds-greeting">
              {title && <h1>{title}</h1>}
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>

          <div className="ds-header-actions" ref={actionsRef}>
            {headerExtra}

            <div className="ds-popover-anchor">
              <button
                type="button"
                className="ds-notification-btn"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => {
                  setMenuOpen(false);
                  setNotifOpen((o) => !o);
                }}
              >
                <BellIcon />
                {unreadCount > 0 && <span className="ds-notification-dot" />}
              </button>

              {notifOpen && (
                <div className="ds-notification-popup open" role="region" aria-label="Notifications">
                  <div className="ds-notif-header">
                    <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ""}</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="ds-notif-mark-all"
                        onClick={handleMarkAllRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="ds-notif-list">
                    {notifications.length > 0 ? (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          className={`ds-notif-item ${n.read ? "" : "unread"}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <div className={`ds-notif-item-icon ${n.type === "alert" ? "red" : n.type === "match" ? "green" : ""}`}>
                            <BellIcon />
                          </div>
                          <div className="ds-notif-item-body">
                            <p>{n.message}</p>
                            <span className="ds-notif-time">{formatRelativeTime(n.createdAt)}</span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="ds-notif-empty">You&apos;re all caught up!</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="ds-popover-anchor">
              <button
                type="button"
                className="ds-avatar"
                aria-label="Account menu"
                aria-expanded={menuOpen}
                onClick={() => {
                  setNotifOpen(false);
                  setMenuOpen((o) => !o);
                }}
                title={displayName}
              >
                {avatarInitial}
              </button>

              {menuOpen && (
                <div className="ds-account-menu" role="menu">
                  <div className="ds-account-meta">
                    <strong>{displayName}</strong>
                    <span>{user?.email || ""}</span>
                  </div>
                  <button type="button" role="menuitem" onClick={() => goTo("profile")}>
                    View Impact &amp; Profile
                  </button>
                  <button type="button" role="menuitem" onClick={() => goTo("profile-edit")}>
                    Edit Profile Settings
                  </button>
                  <button type="button" role="menuitem" onClick={() => goTo("report")}>
                    Report a Crisis
                  </button>
                  <hr />
                  <button
                    type="button"
                    role="menuitem"
                    className="danger"
                    onClick={handleLogout}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="ds-content-wrapper">{children}</main>
      </div>
    </div>
  );
}
