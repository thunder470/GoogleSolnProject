const mongoose = require("mongoose");
const Opportunity = require("../models/Opportunity");
const Activity = require("../models/Activity");
const User = require("../models/User");
const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");

function parseNumber(value, fallback = null) {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidId(id, label = "Opportunity") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} ID`);
  }
}

function buildLocationFilter({ longitude, latitude, maxDistanceKm }, useGeoWithin = false) {
  const lng = parseNumber(longitude);
  const lat = parseNumber(latitude);

  if (lng === null || lat === null) return {};

  const maxDistance = Math.max(1, parseNumber(maxDistanceKm, 10));

  if (useGeoWithin) {
    // MongoDB countDocuments() rejects $near; $geoWithin/$centerSphere is safe for counting.
    return {
      location: {
        $geoWithin: {
          $centerSphere: [[lng, lat], maxDistance / 6378.1]
        }
      }
    };
  }

  return {
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [lng, lat]
        },
        $maxDistance: maxDistance * 1000
      }
    }
  };
}

async function listOpportunities(filters = {}) {
  const {
    category,
    subCategory,
    urgency,
    status = "open",
    sourceType,
    location,
    search,
    ngoId,
    page = 1,
    limit = 20,
    longitude,
    latitude,
    maxDistanceKm
  } = filters;

  const baseQuery = {};

  if (category && category !== "all") baseQuery.category = String(category).toLowerCase();
  if (subCategory) baseQuery.subCategory = subCategory;
  if (urgency && urgency !== "all") baseQuery.urgency = String(urgency).toLowerCase();
  if (status && status !== "all") baseQuery.status = status;
  if (sourceType) baseQuery.sourceType = sourceType;
  if (location) {
    baseQuery["location.address"] = { $regex: escapeRegex(location), $options: "i" };
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    baseQuery.$or = [
      { title: regex },
      { description: regex },
      { "location.address": regex },
      { "sourceDetails.name": regex }
    ];
  }
  if (ngoId && mongoose.Types.ObjectId.isValid(ngoId)) baseQuery.ngoId = ngoId;

  const findQuery = {
    ...baseQuery,
    ...buildLocationFilter({ longitude, latitude, maxDistanceKm }, false)
  };
  const countQuery = {
    ...baseQuery,
    ...buildLocationFilter({ longitude, latitude, maxDistanceKm }, true)
  };

  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    Opportunity.find(findQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("createdBy", "name email")
      .populate("ngoId", "name"),
    Opportunity.countDocuments(countQuery)
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit)
    }
  };
}

async function getOpportunityById(opportunityId) {
  assertValidId(opportunityId);

  const opportunity = await Opportunity.findById(opportunityId)
    .populate("createdBy", "name email")
    .populate("ngoId", "name description contact");

  if (!opportunity) {
    throw new ApiError(404, "Opportunity not found");
  }

  return opportunity;
}

async function getNearbyOpportunities({ longitude, latitude, maxDistanceKm = 10, limit = 20 }) {
  const lng = parseNumber(longitude);
  const lat = parseNumber(latitude);

  if (lng === null || lat === null) {
    throw new ApiError(400, "longitude and latitude are required for nearby search");
  }

  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const maxDistance = Math.max(1, parseNumber(maxDistanceKm, 10)) * 1000;

  return Opportunity.find({
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [lng, lat]
        },
        $maxDistance: maxDistance
      }
    },
    status: { $in: ["open", "ongoing"] }
  })
    .limit(safeLimit)
    .populate("ngoId", "name")
    .populate("createdBy", "name email");
}

async function joinOpportunity(opportunityId, userId) {
  assertValidId(opportunityId);

  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    throw new ApiError(404, "Opportunity not found");
  }

  if (opportunity.status === "archived" || opportunity.status === "completed") {
    throw new ApiError(400, "This opportunity is no longer accepting volunteers");
  }

  const alreadyJoined = opportunity.participants.some(
    (id) => String(id) === String(userId)
  );
  if (alreadyJoined) {
    return { opportunity, alreadyJoined: true };
  }

  const maxPeople = opportunity.requirements?.peopleNeeded || 0;
  if (maxPeople > 0 && opportunity.participants.length >= maxPeople) {
    throw new ApiError(400, "All volunteer spots for this opportunity are filled");
  }

  opportunity.participants.push(userId);
  await opportunity.save();

  await Promise.all([
    Activity.create({
      userId,
      opportunityId: opportunity._id,
      action: "joined"
    }).catch(() => {}),
    Notification.create({
      userId,
      type: "match",
      message: `You joined "${opportunity.title}". Thank you for stepping up!`,
      data: { opportunityId: opportunity._id }
    }).catch(() => {})
  ]);

  return { opportunity, alreadyJoined: false };
}

async function leaveOpportunity(opportunityId, userId) {
  assertValidId(opportunityId);

  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    throw new ApiError(404, "Opportunity not found");
  }

  opportunity.participants = opportunity.participants.filter(
    (id) => String(id) !== String(userId)
  );
  await opportunity.save();

  return { opportunity };
}

async function completeOpportunity(opportunityId, userId, { hoursContributed = 2 } = {}) {
  assertValidId(opportunityId);

  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    throw new ApiError(404, "Opportunity not found");
  }

  const isJoined = opportunity.participants.some((id) => String(id) === String(userId));
  if (!isJoined) {
    throw new ApiError(400, "Please join this opportunity before marking it completed");
  }

  const alreadyCompleted = (opportunity.completedBy || []).some(
    (entry) => String(entry.userId) === String(userId)
  );
  if (alreadyCompleted) {
    throw new ApiError(409, "You have already marked this opportunity as completed");
  }

  const safeHours = Math.min(24, Math.max(0.5, Number(hoursContributed) || 2));
  const needed = Math.max(1, opportunity.requirements?.peopleNeeded || 1);
  const affected = Math.max(1, opportunity.impact?.peopleAffected || needed);
  const peopleCredited = Math.max(1, Math.min(25, Math.round(affected / needed)));

  opportunity.completedBy.push({
    userId,
    completedAt: new Date(),
    hoursContributed: safeHours
  });
  await opportunity.save();

  const user = await User.findById(userId);
  if (user) {
    user.stats = {
      peopleHelped: (user.stats?.peopleHelped || 0) + peopleCredited,
      hoursContributed: (user.stats?.hoursContributed || 0) + safeHours,
      tasksCompleted: (user.stats?.tasksCompleted || 0) + 1
    };
    await user.save();
  }

  await Promise.all([
    Activity.create({
      userId,
      opportunityId: opportunity._id,
      action: "completed",
      metadata: { hoursContributed: safeHours, peopleHelped: peopleCredited }
    }).catch(() => {}),
    Notification.create({
      userId,
      type: "update",
      message: `Completed "${opportunity.title}"! +${peopleCredited} people helped, +${safeHours}h contributed.`,
      data: { opportunityId: opportunity._id }
    }).catch(() => {})
  ]);

  return {
    opportunity,
    credited: {
      peopleHelped: peopleCredited,
      hoursContributed: safeHours,
      tasksCompleted: 1
    },
    stats: user?.stats,
    rankingScore: user?.rankingScore
  };
}

async function toggleSaveOpportunity(opportunityId, userId) {
  assertValidId(opportunityId);

  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    throw new ApiError(404, "Opportunity not found");
  }

  const isSaved = (opportunity.savedBy || []).some((id) => String(id) === String(userId));
  if (isSaved) {
    opportunity.savedBy = opportunity.savedBy.filter((id) => String(id) !== String(userId));
  } else {
    opportunity.savedBy.push(userId);
  }
  await opportunity.save();

  return { saved: !isSaved, opportunityId: opportunity._id };
}

async function getMyTasks(userId) {
  const [joined, completed, saved, reported] = await Promise.all([
    Opportunity.find({ participants: userId }).sort({ updatedAt: -1 }),
    Opportunity.find({ "completedBy.userId": userId }).sort({ updatedAt: -1 }),
    Opportunity.find({ savedBy: userId }).sort({ updatedAt: -1 }),
    Opportunity.find({ createdBy: userId }).sort({ createdAt: -1 })
  ]);

  return { joined, completed, saved, reported };
}

async function createOpportunity(payload) {
  return Opportunity.create(payload);
}

async function archiveExpiredOpportunities() {
  const now = new Date();

  const result = await Opportunity.updateMany(
    {
      expiresAt: { $lt: now },
      status: { $ne: "archived" }
    },
    {
      $set: {
        status: "archived"
      }
    }
  );

  return result.modifiedCount || 0;
}

module.exports = {
  listOpportunities,
  getOpportunityById,
  getNearbyOpportunities,
  joinOpportunity,
  leaveOpportunity,
  completeOpportunity,
  toggleSaveOpportunity,
  getMyTasks,
  createOpportunity,
  archiveExpiredOpportunities
};
