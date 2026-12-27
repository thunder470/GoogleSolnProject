const { lookupCityCoordinates } = require("./locationParser");

const CATEGORY_KEYWORDS = {
  food: ["food", "meal", "hunger", "ration", "feeding", "kitchen", "pantry"],
  education: ["education", "school", "student", "books", "teaching", "tutor", "literacy"],
  medical: ["medical", "health", "hospital", "medicine", "blood", "clinic", "healthcare"],
  disaster: ["flood", "earthquake", "cyclone", "disaster", "relief", "emergency", "rescue"],
  shelter: ["shelter", "blanket", "homeless", "housing", "tent"],
  water: ["water", "sanitation", "hygiene", "drinking"],
  environment: ["environment", "cleanup", "tree", "recycling", "plantation", "climate"]
};

const URGENCY_KEYWORDS = ["urgent", "immediate", "asap", "critical", "emergency", "life-threatening"];
const KNOWN_LOCATIONS = [
  "New Delhi",
  "Delhi",
  "Mumbai",
  "Bengaluru",
  "Bangalore",
  "Chennai",
  "Kolkata",
  "Hyderabad",
  "Pune",
  "Ahmedabad",
  "Jaipur",
  "Lucknow",
  "Surat",
  "Kanpur",
  "Patna",
  "Bhopal",
  "Indore",
  "Nagpur",
  "Chandigarh",
  "Kochi",
  "Noida",
  "Gurugram",
  "Guwahati",
  "Varanasi",
  "India"
];

function normalizeWhitespace(text = "") {
  return String(text).replace(/\s+/g, " ").trim();
}

function isValidHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function inferCategory(text = "") {
  const haystack = text.toLowerCase();

  let best = { value: "general", detected: false };
  let bestCount = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const count = keywords.reduce((acc, kw) => acc + (haystack.includes(kw) ? 1 : 0), 0);
    if (count > bestCount) {
      bestCount = count;
      best = { value: category, detected: true };
    }
  }

  return best;
}

function inferUrgency(text = "") {
  const haystack = text.toLowerCase();

  if (URGENCY_KEYWORDS.some((keyword) => haystack.includes(keyword))) {
    return { value: "high", detected: true };
  }

  if (haystack.includes("soon") || haystack.includes("priority") || haystack.includes("needed")) {
    return { value: "medium", detected: true };
  }

  return { value: "low", detected: false };
}

function extractPeopleAffected(text = "") {
  // Prefer explicit contextual counts like "150 people", "50+ families", "200 children"
  const contextualPattern =
    /\b(\d{1,6})\+?\s+(?:people|families|children|kids|students|patients|volunteers|residents|households|villagers|meals|beneficiaries|persons|individuals)\b/gi;
  const matches = [...text.matchAll(contextualPattern)];
  if (matches.length > 0) {
    const values = matches
      .map((m) => Number(m[1]))
      .filter((v) => Number.isFinite(v) && v > 0 && v < 1000000);
    if (values.length > 0) {
      return Math.max(...values);
    }
  }

  // Fallback: ignore 10-digit phone numbers, zip codes, and calendar years (1900-2099)
  const genericMatches = [...text.matchAll(/\b(\d{1,5})\+?\b/g)];
  const safeValues = genericMatches
    .map((m) => Number(m[1]))
    .filter((v) => Number.isFinite(v) && v >= 5 && v <= 50000 && !(v >= 1990 && v <= 2035));

  return safeValues.length > 0 ? Math.max(...safeValues) : 0;
}

function extractLocationText(title = "", snippet = "") {
  const combined = normalizeWhitespace(`${title} ${snippet}`);

  // 1. Prefer recognized city/country names first so we don't capture half sentences
  for (const location of KNOWN_LOCATIONS) {
    const regex = new RegExp(`\\b${location.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (regex.test(combined)) {
      return location;
    }
  }

  const cityMatch = lookupCityCoordinates(combined);
  if (cityMatch) return cityMatch.city;

  // 2. Fall back to short capitalized place phrases after prepositions
  const phraseMatch = combined.match(
    /\b(?:in|at|near|from)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,2})/
  );
  if (phraseMatch && phraseMatch[1]) {
    return phraseMatch[1].trim();
  }

  return null;
}

function extractPhone(text = "") {
  const phoneMatch = text.match(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b|\b\d{10}\b/);
  return phoneMatch ? phoneMatch[0].replace(/\s+/g, "") : null;
}

function extractEmail(text = "") {
  const emailMatch = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
  return emailMatch ? emailMatch[0].toLowerCase() : null;
}

function computeConfidenceScore(parsed) {
  let score = 0;

  if (parsed.title) score += 0.2;
  if (parsed.description && parsed.description.length >= 20) score += 0.2;
  if (parsed.url) score += 0.1;
  if (parsed.category && parsed.category !== "general") score += 0.15;
  if (parsed.urgency === "high") score += 0.1;
  if (parsed.peopleAffected > 0) score += 0.15;
  if (parsed.locationText) score += 0.1;

  return Math.min(1, Number(score.toFixed(2)));
}

function validateSearchResult(result) {
  const title = normalizeWhitespace(result.title || "");
  const description = normalizeWhitespace(result.snippet || result.description || "");

  if (!title || !description) {
    return { valid: false, reason: "Missing title or description" };
  }

  return { valid: true };
}

function parseSearchResult(result) {
  try {
    const title = normalizeWhitespace(result.title || "");
    const description = normalizeWhitespace(result.snippet || result.description || "");
    const url = normalizeWhitespace(result.link || "");

    const validation = validateSearchResult({ title, snippet: description, link: url });
    if (!validation.valid) {
      return { valid: false, reason: validation.reason };
    }

    const searchableText = `${title} ${description}`;
    const inferredCategory = inferCategory(searchableText);
    const inferredUrgency = inferUrgency(searchableText);
    const extractedPhone = extractPhone(searchableText);
    const extractedEmail = extractEmail(searchableText);

    const parsed = {
      title,
      description,
      url,
      category: inferredCategory.value,
      categoryDetected: inferredCategory.detected,
      urgency: inferredUrgency.value,
      urgencyDetected: inferredUrgency.detected,
      peopleAffected: extractPeopleAffected(searchableText),
      locationText: extractLocationText(title, description),
      contact: {
        phone: extractedPhone,
        email: extractedEmail,
        sourceText: description
      }
    };

    parsed.address = parsed.locationText || "";
    parsed.rawAddressText = parsed.locationText || "";
    parsed.confidenceScore = computeConfidenceScore(parsed);

    return {
      valid: true,
      parsed
    };
  } catch (error) {
    const fallbackTitle = normalizeWhitespace(result?.title || "");
    const fallbackDescription = normalizeWhitespace(result?.snippet || result?.description || "");
    const fallbackUrl = normalizeWhitespace(result?.link || "");

    return {
      valid: false,
      parsed: {
        title: fallbackTitle,
        description: fallbackDescription,
        url: fallbackUrl,
        category: "general",
        categoryDetected: false,
        urgency: "low",
        urgencyDetected: false,
        peopleAffected: 0,
        locationText: null,
        address: "",
        rawAddressText: "",
        contact: {
          phone: null,
          email: null,
          sourceText: fallbackDescription
        },
        confidenceScore: 0
      },
      reason: `Parser fallback: ${error.message}`
    };
  }
}

module.exports = {
  parseSearchResult,
  validateSearchResult,
  isValidHttpUrl,
  extractPeopleAffected,
  extractLocationText,
  inferCategory,
  inferUrgency,
  computeConfidenceScore
};
