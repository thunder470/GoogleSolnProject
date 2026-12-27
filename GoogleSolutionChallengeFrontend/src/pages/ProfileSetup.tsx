import { useState, useEffect } from "react";
import { setupProfile } from "../api/auth";
import { getToken, getUser, setUser } from "../api/api";
import { navigate } from "../navigation";
import "../css/auth.css";
import "../css/profile.css";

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
  { label: "Weekdays", icon: "📅" },
  { label: "Weekends", icon: "🌅" },
  { label: "Mornings", icon: "🌄" },
  { label: "Afternoons", icon: "🌞" },
  { label: "Evenings", icon: "🌆" },
  { label: "Flexible", icon: "⏰" },
];

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ width: "12px", height: "12px" }} aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export default function ProfileSetupPage() {
  const [step, setStep] = useState(1);
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [availability, setAvailability] = useState("");
  const [address, setAddress] = useState("");
  const [locating, setLocating] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!getToken()) navigate("login");
  }, []);

  const toggleSkill = (s: string) => {
    setSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };
  const toggleInterest = (i: string) => {
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  };

  function handleAutoDetect() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser. Please enter your city manually.");
      return;
    }
    setError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
          );
          const data = await res.json();
          const city =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.county;
          const state = data.address?.state;
          if (city && state) setAddress(`${city}, ${state}`);
          else if (city) setAddress(city);
          else if (data.display_name) setAddress(String(data.display_name).split(",")[0]);
          else setAddress(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`);
        } catch {
          setError("Could not resolve your city name. Please enter your location manually.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError("Location access was denied. Please enter your city or address manually.");
      }
    );
  }

  async function handleComplete() {
    setError("");
    setLoading(true);
    try {
      const profile = await setupProfile({
        skills,
        interests,
        availability: availability || "Flexible",
        location: { address: address.trim() || "Remote" },
      });

      const current = getUser();
      setUser({
        id: profile._id || current?.id,
        name: profile.name || current?.name,
        email: profile.email,
        isProfileComplete: true,
        profileCompleted: true,
      });

      navigate("dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Profile setup failed");
    } finally {
      setLoading(false);
    }
  }

  const percent = step === 1 ? 33 : step === 2 ? 67 : 100;

  return (
    <div className="auth-root">
      <aside className="auth-left profile-left">
        <div className="profile-left-content">
          <div className="auth-logo" style={{ marginBottom: "20px" }}>
            <div className="auth-logo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <span className="auth-logo-text" style={{ fontSize: "18px" }}>Smart Aid</span>
          </div>

          <div className="auth-heading-block" style={{ marginBottom: "24px" }}>
            <h1 style={{ fontSize: "30px" }}>Complete Your Profile</h1>
            <p style={{ fontSize: "15px", color: "#475569" }}>
              Help us match you with the right volunteer opportunities
            </p>
          </div>

          <nav className="ill-card profile-tracker-card" aria-label="Onboarding progress">
            <div className="tracker-top">
              <span className="tracker-step-text">Step {step} of 3</span>
              <span className="tracker-pct-text">{percent}% Complete</span>
            </div>
            <div className="tracker-bar-bg" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="tracker-bar-fill" style={{ width: `${percent}%` }} />
            </div>
            <ol className="tracker-steps" style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li
                className={`tracker-node ${step >= 1 ? "active" : ""} ${step > 1 ? "completed" : ""}`}
                aria-current={step === 1 ? "step" : undefined}
              >
                <div className="tracker-circle">{step > 1 ? <CheckIcon /> : "1"}</div>
                <span className="tracker-label">Skills</span>
              </li>
              <li
                className={`tracker-node ${step >= 2 ? "active" : ""} ${step > 2 ? "completed" : ""}`}
                aria-current={step === 2 ? "step" : undefined}
              >
                <div className="tracker-circle">{step > 2 ? <CheckIcon /> : "2"}</div>
                <span className="tracker-label">Availability</span>
              </li>
              <li
                className={`tracker-node ${step === 3 ? "active" : ""}`}
                aria-current={step === 3 ? "step" : undefined}
              >
                <div className="tracker-circle">3</div>
                <span className="tracker-label">Location</span>
              </li>
            </ol>
          </nav>
        </div>
      </aside>

      <main className="auth-right" style={{ alignItems: "flex-start", overflowY: "auto", paddingTop: "48px" }}>
        <div className="auth-form-container" style={{ maxWidth: "460px", gap: "20px" }}>
          {step === 1 && (
            <div className="profile-step-block">
              <div className="step-header">
                <div className="step-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <circle cx="12" cy="8" r="7" />
                    <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                  </svg>
                  Your Skills
                </div>
                <p className="step-subtitle">Select all skills that apply (choose at least 1)</p>
              </div>

              <div className="pill-grid">
                {ALL_SKILLS.map((s) => {
                  const selected = skills.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      className={`pill ${selected ? "selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => toggleSkill(s)}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              <div className="step-header" style={{ marginTop: "28px" }}>
                <div className="step-title">
                  <svg className="green" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                  Areas of Interest
                </div>
                <p className="step-subtitle">What causes are you passionate about?</p>
              </div>

              <div className="pill-grid" style={{ marginBottom: 0 }}>
                {ALL_INTERESTS.map((i) => {
                  const selected = interests.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`pill ${selected ? "selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => toggleInterest(i)}
                    >
                      {i}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="profile-step-block">
              <div className="step-header">
                <div className="step-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  Your Availability
                </div>
                <p className="step-subtitle">When are you typically available to volunteer?</p>
              </div>

              <div className="availability-grid">
                {AVAILABILITIES.map((a) => {
                  const selected = availability === a.label;
                  return (
                    <button
                      key={a.label}
                      type="button"
                      className={`avail-card ${selected ? "selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => setAvailability(a.label)}
                    >
                      <span aria-hidden="true">{a.icon}</span>
                      <span>{a.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pro-tip">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 18h6" />
                  <path d="M10 22h4" />
                  <path d="M12 2v1" />
                  <path d="M12 7a5 5 0 0 0-5 5c0 2 1.5 3.5 2 5h6c.5-1.5 2-3 2-5a5 5 0 0 0-5-5z" />
                </svg>
                <div>
                  <div className="pro-tip-title">Pro Tip</div>
                  <div className="pro-tip-desc">
                    Volunteers with flexible availability match faster with urgent community requests.
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="profile-step-block">
              <div className="step-header">
                <div className="step-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  Your Location
                </div>
                <p className="step-subtitle">Help us surface opportunities near you</p>
              </div>

              <button
                type="button"
                className="loc-auto-btn"
                onClick={handleAutoDetect}
                disabled={locating}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {locating ? "Detecting location…" : "Auto-Detect My Location"}
              </button>

              <div className="loc-divider">Or enter manually</div>

              <div className="loc-input-group">
                <label htmlFor="setup-address">City or Address</label>
                <input
                  id="setup-address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="e.g., Mumbai, Maharashtra"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (error) setError("");
                  }}
                />
              </div>

              <div className="success-banner">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M22 4L12 14.01l-3-3" />
                </svg>
                <div>
                  <div className="success-title">Almost Done!</div>
                  <div className="success-desc">
                    Click complete to start exploring opportunities tailored to your skills and interests.
                  </div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <div className="profile-footer">
            {step > 1 && (
              <button
                className="auth-btn-secondary btn-back"
                type="button"
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
              >
                &larr; Back
              </button>
            )}

            {step < 3 ? (
              <button
                className="auth-btn-primary btn-next"
                style={{ width: step === 1 ? "100%" : "auto" }}
                type="button"
                onClick={() => {
                  if (step === 1 && skills.length < 1) {
                    setError("Please select at least one skill to continue.");
                    return;
                  }
                  if (step === 2 && !availability) {
                    setError("Please choose your typical availability.");
                    return;
                  }
                  setError("");
                  setStep(step + 1);
                }}
              >
                Continue &rarr;
              </button>
            ) : (
              <button
                className="auth-btn-primary btn-next"
                type="button"
                onClick={handleComplete}
                disabled={loading}
              >
                {loading ? "Saving…" : "Complete Profile"}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
