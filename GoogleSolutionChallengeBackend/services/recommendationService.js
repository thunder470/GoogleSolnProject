const Opportunity = require("../models/Opportunity");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");

// Maps human-friendly profile skill/interest labels to canonical opportunity categories.
const CATEGORY_ALIASES = {
  food: ["food", "food distribution", "hunger", "meal", "nutrition", "kitchen"],
  education: ["education", "teaching", "tutoring", "children & youth", "children", "youth", "school", "literacy"],
  medical: ["medical", "healthcare", "health", "first aid", "nursing", "counseling", "elderly care"],
  disaster: ["disaster", "disaster relief", "disaster response", "emergency", "rescue", "logistics", "construction"],
  environment: ["environment", "environmental", "climate", "cleanup", "recycling", "animal welfare"],
  shelter: ["shelter", "housing", "blanket", "construction", "homeless"],
  water: ["water", "water supply", "sanitation", "hygiene"],
  general: ["community development", "translation", "it support", "fundraising", "photography", "general"]
};

function expandTerms(values = []) {
  const lowered = values.map((v) => String(v || "").trim().toLowerCase()).filter(Boolean);
  const categories = new Set();

  for (const term of lowered) {
    for (const [cat, aliases] of Object.entries(CATEGORY_ALIASES)) {
      if (aliases.some((alias) => term === alias || term.includes(alias) || alias.includes(term))) {
        categories.add(cat);
      }
    }
  }

  return { terms: lowered, categories };
}

function scoreOpportunity(opp, user) {
  const interestInfo = expandTerms(user?.interests || []);
  const skillInfo = expandTerms(user?.skills || []);
  const category = String(opp.category || "general").toLowerCase();
  const searchable = [
    opp.title,
    opp.description,
    ...(opp.tags || []),
    ...(opp.requirements?.skillsRequired || [])
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  let score = 0;
  const reasons = [];

  if (interestInfo.categories.has(category)) {
    score += 35;
    reasons.push(`Matches your ${category} interest`);
  }
  if (skillInfo.categories.has(category)) {
    score += 25;
    reasons.push(`Fits your ${category} skills`);
  }

  const matchedSkills = skillInfo.terms.filter((term) => term.length >= 3 && searchable.includes(term));
  if (matchedSkills.length > 0) {
    score += Math.min(20, matchedSkills.length * 10);
    reasons.push(`Uses ${matchedSkills[0]}`);
  }

  const userAddress = String(user?.location?.address || "").trim().toLowerCase();
  const oppAddress = String(opp.location?.address || "").trim().toLowerCase();
  if (userAddress && oppAddress && userAddress !== "remote") {
    const userCity = userAddress.split(",")[0].trim();
    if (userCity.length >= 3 && oppAddress.includes(userCity)) {
      score += 15;
      reasons.push("Near your location");
    }
  }

  if (opp.urgency === "high") {
    score += 10;
    reasons.push("High urgency");
  } else if (opp.urgency === "medium") {
    score += 5;
  }

  const matchPercent = Math.min(99, Math.max(40, score + 30));

  return {
    score,
    matchPercent,
    matchReasons: reasons.slice(0, 3)
  };
}

async function getRecommendations(userId, limit = 8) {
  const user = await User.findById(userId).select("-password");
  if (!user) throw new ApiError(404, "User not found");

  const opportunities = await Opportunity.find({
    status: { $in: ["open", "ongoing"] }
  })
    .populate("ngoId", "name")
    .lean();

  const scored = opportunities.map((opp) => {
    const { score, matchPercent, matchReasons } = scoreOpportunity(opp, user);
    return {
      ...opp,
      matchScore: score,
      matchPercent,
      matchReasons
    };
  });

  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return scored.slice(0, Math.min(50, Math.max(1, limit)));
}

module.exports = { getRecommendations, scoreOpportunity, expandTerms };
