import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import { navigate } from "../navigation";
import { updateProfile, fetchProfile, logout } from "../api/auth";
import { getToken, getUser, setUser, isAuthFailure } from "../api/api";
import AppShell from "../components/AppShell";

const ALL_SKILLS = [
  "Teaching", "Medical", "First Aid", "Logistics", "Food Distribution",
  "Translation", "Construction", "IT Support", "Counseling",
  "Fundraising", "Photography"
];

const ALL_INTERESTS = [
  "Food", "Education", "Healthcare", "Disaster Relief",
  "Environment", "Shelter", "Water Supply", "Community Development"
];

const AVAILABILITIES = [
  "Weekdays", "Weekends", "Mornings", "Afternoons", "Evenings", "Flexible"
];

export default function ProfileEditPage() {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [name, setName] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [availability, setAvailability] = useState("Flexible");
  const [address, setAddress] = useState("");

  useEffect(() => {
    if (!getToken()) {
      navigate("login");
      return;
    }

    let cancelled = false;
    fetchProfile()
      .then((prof) => {
        if (cancelled) return;
        setName(prof.name || "");
        setSkills(prof.skills || []);
        setInterests(prof.interests || []);
        if (prof.availability) setAvailability(prof.availability);
        if (prof.location?.address) setAddress(prof.location.address);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isAuthFailure(err)) {
          logout();
          navigate("login");
        } else {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load profile.");
        }
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function toggleValue(
    list: string[],
    setter: (next: string[]) => void,
    item: string
  ) {
    const exists = list.some((x) => x.toLowerCase() === item.toLowerCase());
    if (exists) {
      setter(list.filter((x) => x.toLowerCase() !== item.toLowerCase()));
    } else {
      setter([...list, item]);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccess(false);

    try {
      const updated = await updateProfile({
        name: name.trim() || undefined,
        skills,
        interests,
        availability,
        location: { address: address.trim() },
      });
      const current = getUser();
      setUser({
        id: updated._id || current?.id,
        name: updated.name || current?.name,
        email: updated.email || current?.email || "",
        isProfileComplete: true,
        profileCompleted: true,
      });
      setSuccess(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell
      activeRoute="profile-edit"
      title="Edit Profile"
      subtitle="Keep your skills, interests, and location up to date for better task matches"
    >
      <div style={{ padding: "32px 24px", maxWidth: "740px", margin: "0 auto", width: "100%" }}>
        {fetching ? (
          <div className="ds-state-box" role="status">
            <div className="ds-spinner" />
            <p>Loading profile editor…</p>
          </div>
        ) : (
          <div
            style={{
              background: "var(--card-bg)",
              borderRadius: "16px",
              padding: "32px",
              border: "1px solid var(--border)",
              boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
            }}
          >
            {success && (
              <div
                role="status"
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "14px 16px",
                  borderRadius: "10px",
                  marginBottom: "20px",
                  fontWeight: 500,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <span>Profile updated successfully!</span>
                <button
                  type="button"
                  className="ds-card-btn secondary"
                  style={{ width: "auto", padding: "6px 12px" }}
                  onClick={() => navigate("profile")}
                >
                  View Profile
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                style={{
                  background: "#fee2e2",
                  color: "#991b1b",
                  padding: "14px 16px",
                  borderRadius: "10px",
                  marginBottom: "20px",
                  fontWeight: 500,
                }}
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div>
                <label htmlFor="edit-name" style={{ display: "block", marginBottom: "8px", fontSize: "13px", color: "var(--text-strong)", fontWeight: 600 }}>
                  Display Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    color: "var(--text-strong)",
                    fontSize: "15px",
                  }}
                />
              </div>

              <div>
                <span style={{ display: "block", marginBottom: "10px", fontSize: "13px", color: "var(--text-strong)", fontWeight: 600 }}>
                  Your Skills
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {ALL_SKILLS.map((s) => {
                    const isSelected = skills.some((x) => x.toLowerCase() === s.toLowerCase());
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => toggleValue(skills, setSkills, s)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "999px",
                          cursor: "pointer",
                          fontSize: "13px",
                          fontWeight: 500,
                          border: "1px solid",
                          background: isSelected ? "#e0e7ff" : "#f8fafc",
                          color: isSelected ? "#3730a3" : "var(--text-muted)",
                          borderColor: isSelected ? "#a5b4fc" : "var(--border)",
                        }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span style={{ display: "block", marginBottom: "10px", fontSize: "13px", color: "var(--text-strong)", fontWeight: 600 }}>
                  Your Interests
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {ALL_INTERESTS.map((i) => {
                    const isSelected = interests.some((x) => x.toLowerCase() === i.toLowerCase());
                    return (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => toggleValue(interests, setInterests, i)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "999px",
                          cursor: "pointer",
                          fontSize: "13px",
                          fontWeight: 500,
                          border: "1px solid",
                          background: isSelected ? "#ffedd5" : "#f8fafc",
                          color: isSelected ? "#9a3412" : "var(--text-muted)",
                          borderColor: isSelected ? "#fdba74" : "var(--border)",
                        }}
                      >
                        {i}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="edit-availability" style={{ display: "block", marginBottom: "8px", fontSize: "13px", color: "var(--text-strong)", fontWeight: 600 }}>
                  Availability
                </label>
                <select
                  id="edit-availability"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    color: "var(--text-strong)",
                    fontSize: "15px",
                  }}
                >
                  {AVAILABILITIES.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-address" style={{ display: "block", marginBottom: "8px", fontSize: "13px", color: "var(--text-strong)", fontWeight: 600 }}>
                  Location Address
                </label>
                <input
                  id="edit-address"
                  type="text"
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  placeholder="e.g., Mumbai, Maharashtra"
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    color: "var(--text-strong)",
                    fontSize: "15px",
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => navigate("profile")}
                  style={{
                    flex: 1,
                    padding: "12px 16px",
                    background: "#f1f5f9",
                    color: "var(--text-strong)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "14px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    flex: 2,
                    padding: "12px 16px",
                    background: "var(--primary)",
                    color: "#fff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "14px",
                    cursor: loading ? "not-allowed" : "pointer",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Saving Changes…" : "Save Profile Changes"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
