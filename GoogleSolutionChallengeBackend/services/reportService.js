const Opportunity = require("../models/Opportunity");
const Submission = require("../models/Submission");
const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const { parseLocation } = require("../utils/locationParser");
const { detectCategory } = require("../utils/aiClassifier");

const CATEGORY_MAP = {
  other: "general",
  healthcare: "medical",
  "food distribution": "food",
  "disaster relief": "disaster",
  "disaster response": "disaster"
};

function normalizeCategory(rawCategory, description) {
  const candidate = String(rawCategory || "").trim().toLowerCase();
  const mapped = CATEGORY_MAP[candidate] || candidate;
  const allowed = Opportunity.ALLOWED_CATEGORIES || [
    "food", "education", "medical", "disaster", "environment", "shelter", "water", "general"
  ];
  if (mapped && allowed.includes(mapped)) return mapped;
  return detectCategory(description) || "general";
}

function normalizeUrgency(rawUrgency) {
  const candidate = String(rawUrgency || "medium").trim().toLowerCase();
  if (candidate === "critical") return "high";
  const allowed = Opportunity.ALLOWED_URGENCY || ["low", "medium", "high"];
  return allowed.includes(candidate) ? candidate : "medium";
}

function normalizeInput(payload = {}) {
  const desc = String(payload.description || "").trim();
  const rawAddress =
    typeof payload.location === "string"
      ? payload.location.trim()
      : String(payload.location?.address || "").trim();

  const category = normalizeCategory(payload.category, desc);
  const urgency = normalizeUrgency(payload.urgency);
  const peopleAffected = Math.max(0, Number(payload.peopleAffected) || 0);
  const peopleNeeded = Math.max(1, Number(payload.peopleNeeded || payload.requirements?.peopleNeeded) || 1);

  const locationObj = parseLocation(
    rawAddress || desc,
    payload.location?.coordinates
  );
  // Keep user-entered structured address intact.
  if (rawAddress) {
    locationObj.address = rawAddress;
  }

  const contact = payload.contact
    ? {
        name: payload.contact.name ? String(payload.contact.name).trim() : undefined,
        phone: payload.contact.phone ? String(payload.contact.phone).trim() : undefined,
        email: payload.contact.email ? String(payload.contact.email).trim().toLowerCase() : undefined
      }
    : undefined;

  return {
    title: String(payload.title || "").trim(),
    description: desc,
    category,
    urgency,
    peopleAffected,
    peopleNeeded,
    location: locationObj,
    contact,
    status: payload.status === "draft" ? "draft" : "submitted"
  };
}

async function createReport(payload, userId = null) {
  const normalized = normalizeInput(payload);

  if (!normalized.title || !normalized.description) {
    throw new ApiError(400, "Title and description are required");
  }

  const submission = await Submission.create({
    type: "form",
    rawData: payload,
    parsedData: {
      title: normalized.title,
      description: normalized.description,
      category: normalized.category,
      urgency: normalized.urgency,
      peopleAffected: normalized.peopleAffected,
      peopleNeeded: normalized.peopleNeeded,
      locationAddress: normalized.location.address,
      reportStatus: normalized.status
    },
    processingStatus: "pending",
    createdBy: userId || undefined
  });

  if (normalized.status === "draft") {
    submission.processingStatus = "processed";
    submission.errorMessage = undefined;
    await submission.save();

    return {
      isDraft: true,
      submission,
      opportunity: null
    };
  }

  const severityScore =
    normalized.urgency === "high" ? 85 : normalized.urgency === "medium" ? 55 : 30;

  const opportunity = await Opportunity.create({
    title: normalized.title,
    description: normalized.description,
    category: normalized.category,
    urgency: normalized.urgency,
    sourceType: "user",
    sourceDetails: {
      name: "Community Report"
    },
    location: normalized.location,
    contact: normalized.contact,
    requirements: {
      peopleNeeded: normalized.peopleNeeded,
      skillsRequired: Array.isArray(payload.skillsRequired) ? payload.skillsRequired : [],
      resourcesNeeded: Array.isArray(payload.resourcesNeeded) ? payload.resourcesNeeded : []
    },
    impact: {
      peopleAffected: normalized.peopleAffected,
      severityScore
    },
    schedule: {
      isFlexible: true
    },
    status: "open",
    createdBy: userId || undefined
  });

  submission.processingStatus = "processed";
  submission.linkedOpportunityId = opportunity._id;
  submission.errorMessage = undefined;
  await submission.save();

  if (userId) {
    await Notification.create({
      userId,
      type: "alert",
      message: `Your crisis report "${opportunity.title}" is now live and visible to volunteers.`,
      data: { opportunityId: opportunity._id }
    }).catch(() => {});
  }

  return {
    isDraft: false,
    submission,
    opportunity
  };
}

module.exports = {
  createReport,
  normalizeInput,
  normalizeCategory,
  normalizeUrgency
};
