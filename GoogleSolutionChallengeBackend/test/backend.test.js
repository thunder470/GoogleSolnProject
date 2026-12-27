const test = require("node:test");
const assert = require("node:assert/strict");

const { detectCategory } = require("../utils/aiClassifier");
const { parseLocation, hasValidCoordinates } = require("../utils/locationParser");
const {
  parseSearchResult,
  extractPeopleAffected,
  extractLocationText,
  computeConfidenceScore
} = require("../utils/parser");
const { scoreOpportunity } = require("../services/recommendationService");
const { normalizeInput } = require("../services/reportService");

test("detectCategory classifies core categories accurately", () => {
  assert.equal(detectCategory("Urgent meal and food ration drive"), "food");
  assert.equal(detectCategory("Volunteer school books and teaching"), "education");
  assert.equal(detectCategory("Free hospital clinic and blood donation camp"), "medical");
  assert.equal(detectCategory("Emergency flood relief rescue team"), "disaster");
  assert.equal(detectCategory("Coastal plastic cleanup and tree plantation"), "environment");
  assert.equal(detectCategory("Night shelter blankets for homeless families"), "shelter");
  assert.equal(detectCategory("Clean drinking water and sanitation support"), "water");
  assert.equal(detectCategory("Community coordination call"), "general");
});

test("parseLocation resolves known city coordinates and preserves explicit coords", () => {
  const mumbai = parseLocation("Dadar East, Mumbai");
  assert.equal(hasValidCoordinates(mumbai.coordinates), true);
  assert.equal(mumbai.city, "Mumbai");
  assert.equal(mumbai.address, "Dadar East, Mumbai");

  const custom = parseLocation("Relief Camp", [77.123, 28.456]);
  assert.deepEqual(custom.coordinates, [77.123, 28.456]);

  const unknown = parseLocation("");
  assert.equal(hasValidCoordinates(unknown.coordinates), false);
  assert.equal(unknown.address, "Not specified");
});

test("extractPeopleAffected ignores years and phone numbers", () => {
  assert.equal(extractPeopleAffected("Flood drive 2026 call 9876543210 for info"), 0);
  assert.equal(extractPeopleAffected("Urgent food needed for 150 families in 2026 call 9876543210"), 150);
  assert.equal(extractPeopleAffected("Helping 25+ children with school books"), 25);
});

test("extractLocationText finds known Indian cities cleanly", () => {
  assert.equal(
    extractLocationText("Food camp in Bengaluru", "Volunteers needed to help feed 80 people"),
    "Bengaluru"
  );
  assert.equal(
    extractLocationText("Winter blankets", "Emergency drive in New Delhi for homeless"),
    "New Delhi"
  );
});

test("parseSearchResult produces structured opportunity payload", () => {
  const result = parseSearchResult({
    title: "Urgent Medical Camp in Mumbai",
    link: "https://example.org/camp",
    snippet: "Helping 120 patients in Mumbai. Call 9820012345 or email help@clinic.org."
  });
  assert.equal(result.valid, true);
  assert.equal(result.parsed.category, "medical");
  assert.equal(result.parsed.urgency, "high");
  assert.equal(result.parsed.peopleAffected, 120);
  assert.equal(result.parsed.locationText, "Mumbai");
  assert.equal(result.parsed.contact.email, "help@clinic.org");
  assert.equal(result.parsed.contact.phone, "9820012345");
  assert.ok(result.parsed.confidenceScore > 0.7);
});

test("computeConfidenceScore rewards detected non-general category including food", () => {
  const foodScore = computeConfidenceScore({
    title: "Food Drive",
    description: "Distributing nutritious meals across community centers.",
    url: "https://example.org/food",
    category: "food",
    urgency: "medium",
    peopleAffected: 100,
    locationText: "Delhi"
  });
  const generalScore = computeConfidenceScore({
    title: "Food Drive",
    description: "Distributing nutritious meals across community centers.",
    url: "https://example.org/food",
    category: "general",
    urgency: "medium",
    peopleAffected: 100,
    locationText: "Delhi"
  });
  assert.ok(foodScore > generalScore);
});

test("scoreOpportunity matches human-friendly skills/interests to canonical categories", () => {
  const user = {
    skills: ["First Aid", "Logistics"],
    interests: ["Healthcare", "Disaster Relief"],
    location: { address: "Mumbai, Maharashtra" }
  };

  const medicalOpp = {
    title: "Blood Camp in Mumbai",
    description: "Need volunteers for first aid triage",
    category: "medical",
    urgency: "high",
    location: { address: "Dadar, Mumbai" },
    requirements: { skillsRequired: ["First Aid"] },
    tags: ["medical"]
  };

  const envOpp = {
    title: "Park Cleanup in Chennai",
    description: "Picking up plastic waste",
    category: "environment",
    urgency: "low",
    location: { address: "Chennai" },
    requirements: { skillsRequired: [] },
    tags: ["environment"]
  };

  const med = scoreOpportunity(medicalOpp, user);
  const env = scoreOpportunity(envOpp, user);
  assert.ok(med.score > env.score);
  assert.ok(med.matchPercent > env.matchPercent);
  assert.ok(med.matchReasons.length > 0);
});

test("reportService normalizeInput maps legacy categories and preserves address", () => {
  const normalized = normalizeInput({
    title: "Clinic Supplies Needed",
    description: "Urgent bandages needed at neighborhood shelter",
    category: "other",
    urgency: "critical",
    peopleAffected: "40",
    peopleNeeded: "5",
    location: { address: "Clinic at Central Park, New Delhi" },
    status: "submitted"
  });

  assert.equal(normalized.category, "general");
  assert.equal(normalized.urgency, "high");
  assert.equal(normalized.peopleAffected, 40);
  assert.equal(normalized.peopleNeeded, 5);
  assert.equal(normalized.location.address, "Clinic at Central Park, New Delhi");
  assert.equal(hasValidCoordinates(normalized.location.coordinates), true);
});
