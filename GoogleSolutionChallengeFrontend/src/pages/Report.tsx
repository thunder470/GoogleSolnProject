import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import { navigate } from "../navigation";
import { submitReport } from "../api/auth";
import type { Opportunity } from "../api/auth";
import { getToken } from "../api/api";
import AppShell from "../components/AppShell";
import { CATEGORY_OPTIONS, openTaskDetail } from "../utils/taskHelpers";

const URGENCY_LABELS = ["Low", "Medium", "High"];
const URGENCY_COLORS = ["#15803d", "#b45309", "#dc2626"];
const API_URGENCY_MAP = ["low", "medium", "high"];

export default function ReportPage() {
  const [loading, setLoading] = useState(false);
  const [createdOpp, setCreatedOpp] = useState<Opportunity | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState("");
  const [peopleAffected, setPeopleAffected] = useState("");
  const [peopleNeeded, setPeopleNeeded] = useState("5");
  const [urgencyVal, setUrgencyVal] = useState(2);
  const [details, setDetails] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  useEffect(() => {
    if (!getToken()) navigate("login");
  }, []);

  async function submitWithMode(status: "submitted" | "draft") {
    setErrorMsg("");
    setCreatedOpp(null);
    setDraftSaved(false);

    if (!address.trim() || !details.trim()) {
      setErrorMsg("Please provide both a location and description of the need.");
      return;
    }
    if (status === "submitted" && !category) {
      setErrorMsg("Please select a category for this report.");
      return;
    }

    setLoading(true);
    try {
      const generatedTitle =
        title.trim() ||
        `${category ? category.charAt(0).toUpperCase() + category.slice(1) : "Community"} Aid Needed — ${
          address.split(",")[0].trim() || "Local Area"
        }`;

      const res = await submitReport({
        title: generatedTitle,
        description: details.trim(),
        category: category || "general",
        urgency: API_URGENCY_MAP[urgencyVal] || "high",
        peopleAffected: Math.max(1, Number(peopleAffected) || 1),
        peopleNeeded: Math.max(1, Number(peopleNeeded) || 1),
        location: { address: address.trim() },
        contact:
          contactPhone.trim() || contactEmail.trim()
            ? {
                phone: contactPhone.trim() || undefined,
                email: contactEmail.trim() || undefined,
              }
            : undefined,
        status,
      });

      if (status === "draft") {
        setDraftSaved(true);
      } else {
        setCreatedOpp(res.opportunity);
      }

      setTitle("");
      setAddress("");
      setCategory("");
      setPeopleAffected("");
      setPeopleNeeded("5");
      setUrgencyVal(2);
      setDetails("");
      setContactPhone("");
      setContactEmail("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit crisis report.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitWithMode("submitted");
  }

  const inputStyle = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid var(--border-strong)",
    borderRadius: "8px",
    backgroundColor: "#f8fafc",
    fontSize: "15px",
    color: "var(--text-strong)",
  } as const;

  const labelStyle = {
    display: "block",
    fontSize: "13px",
    color: "var(--text-strong)",
    marginBottom: "6px",
    fontWeight: 600,
  } as const;

  return (
    <AppShell
      activeRoute="report"
      title="Report a Crisis"
      subtitle="Share an urgent community need so nearby volunteers and NGOs can respond quickly"
    >
      <div style={{ padding: "32px 24px", maxWidth: "780px", margin: "0 auto", width: "100%" }}>
        <div
          style={{
            background: "var(--card-bg)",
            borderRadius: "16px",
            padding: "32px",
            boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
            border: "1px solid var(--border)",
          }}
        >
          {createdOpp && (
            <div
              role="status"
              style={{
                background: "#dcfce7",
                color: "#166534",
                padding: "16px",
                borderRadius: "10px",
                marginBottom: "24px",
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <strong>Report published!</strong> Volunteers can now view and join &ldquo;{createdOpp.title}&rdquo;.
              </div>
              <button
                type="button"
                className="ds-card-btn primary"
                style={{ width: "auto", padding: "8px 14px" }}
                onClick={() => openTaskDetail(createdOpp)}
              >
                View Task
              </button>
            </div>
          )}

          {draftSaved && (
            <div
              role="status"
              style={{
                background: "#eff6ff",
                color: "#1e40af",
                padding: "14px 16px",
                borderRadius: "10px",
                marginBottom: "24px",
                fontWeight: 500,
              }}
            >
              Draft saved successfully.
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
                marginBottom: "24px",
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <label htmlFor="report-title" style={labelStyle}>
                Headline <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                id="report-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={inputStyle}
                placeholder="e.g., Drinking water needed at Ward 12 relief camp"
              />
            </div>

            <div>
              <label htmlFor="report-address" style={labelStyle}>
                Location <span aria-hidden="true" style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                id="report-address"
                type="text"
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                style={inputStyle}
                placeholder="e.g., Dadar Community Center, Mumbai"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
              <div>
                <label htmlFor="report-category" style={labelStyle}>
                  Category <span aria-hidden="true" style={{ color: "#dc2626" }}>*</span>
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  style={inputStyle}
                >
                  <option value="">Select a category</option>
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-affected" style={labelStyle}>
                  People Affected
                </label>
                <input
                  id="report-affected"
                  type="number"
                  min={1}
                  value={peopleAffected}
                  onChange={(e) => setPeopleAffected(e.target.value)}
                  style={inputStyle}
                  placeholder="Estimated count"
                />
              </div>

              <div>
                <label htmlFor="report-needed" style={labelStyle}>
                  Volunteers Needed
                </label>
                <input
                  id="report-needed"
                  type="number"
                  min={1}
                  value={peopleNeeded}
                  onChange={(e) => setPeopleNeeded(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label htmlFor="report-urgency" style={labelStyle}>
                Urgency Level:{" "}
                <span style={{ color: URGENCY_COLORS[urgencyVal] }}>
                  {URGENCY_LABELS[urgencyVal]}
                </span>
              </label>
              <input
                id="report-urgency"
                type="range"
                min={0}
                max={2}
                step={1}
                value={urgencyVal}
                onChange={(e) => setUrgencyVal(Number(e.target.value))}
                style={{ width: "100%", accentColor: URGENCY_COLORS[urgencyVal], cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--text-muted)" }}>
                <span>Low</span>
                <span>Medium</span>
                <span>High / Critical</span>
              </div>
            </div>

            <div>
              <label htmlFor="report-details" style={labelStyle}>
                Situation Details <span aria-hidden="true" style={{ color: "#dc2626" }}>*</span>
              </label>
              <textarea
                id="report-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                required
                rows={4}
                style={{ ...inputStyle, resize: "vertical" }}
                placeholder="Describe what happened, what supplies or skills are needed, and any safety instructions…"
              />
            </div>

            <fieldset style={{ border: "1px solid var(--border)", borderRadius: "10px", padding: "16px" }}>
              <legend style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-strong)", padding: "0 6px" }}>
                On-site Contact (Optional)
              </legend>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                <div>
                  <label htmlFor="report-phone" style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>
                    Phone
                  </label>
                  <input
                    id="report-phone"
                    type="tel"
                    autoComplete="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    style={inputStyle}
                    placeholder="e.g., 9820012345"
                  />
                </div>
                <div>
                  <label htmlFor="report-email" style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>
                    Email
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    autoComplete="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    style={inputStyle}
                    placeholder="coordinator@example.org"
                  />
                </div>
              </div>
            </fieldset>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                disabled={loading}
                onClick={() => submitWithMode("draft")}
                style={{
                  padding: "12px 22px",
                  background: "#f1f5f9",
                  color: "var(--text-strong)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  fontWeight: 600,
                  fontSize: "14px",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                Save as Draft
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: "12px 28px",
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
                {loading ? "Submitting…" : "Publish Report"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
