const CATEGORY_PATTERNS = [
  { category: "medical", keywords: ["hospital", "medicine", "medical", "health", "clinic", "blood", "doctor", "nurse", "first aid", "ambulance"] },
  { category: "food", keywords: ["food", "meal", "hunger", "ration", "feeding", "kitchen", "nutrition", "grocery", "pantry"] },
  { category: "disaster", keywords: ["flood", "earthquake", "cyclone", "disaster", "relief", "emergency", "wildfire", "landslide", "storm", "rescue"] },
  { category: "education", keywords: ["school", "book", "education", "student", "teach", "tutor", "literacy", "library", "scholarship"] },
  { category: "shelter", keywords: ["shelter", "blanket", "housing", "homeless", "tent", "refuge", "bedding", "clothing"] },
  { category: "water", keywords: ["water", "sanitation", "hygiene", "drinking", "well", "purif"] },
  { category: "environment", keywords: ["environment", "tree", "cleanup", "clean-up", "recycling", "climate", "river", "plantation", "plastic"] }
];

function detectCategory(text) {
  if (!text) return "general";
  const lower = String(text).toLowerCase();

  let bestCategory = "general";
  let bestScore = 0;

  for (const { category, keywords } of CATEGORY_PATTERNS) {
    let score = 0;
    for (const keyword of keywords) {
      if (lower.includes(keyword)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }

  return bestCategory;
}

module.exports = { detectCategory };
