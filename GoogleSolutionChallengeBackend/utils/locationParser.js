const CITY_COORDINATES = {
  delhi: [77.209, 28.6139],
  "new delhi": [77.209, 28.6139],
  mumbai: [72.8777, 19.076],
  bombay: [72.8777, 19.076],
  bengaluru: [77.5946, 12.9716],
  bangalore: [77.5946, 12.9716],
  chennai: [80.2707, 13.0827],
  kolkata: [88.3639, 22.5726],
  hyderabad: [78.4867, 17.385],
  pune: [73.8567, 18.5204],
  ahmedabad: [72.5714, 23.0225],
  jaipur: [75.7873, 26.9124],
  lucknow: [80.9462, 26.8467],
  surat: [72.8311, 21.1702],
  kanpur: [80.3319, 26.4499],
  patna: [85.1376, 25.5941],
  bhopal: [77.4126, 23.2599],
  indore: [75.8577, 22.7196],
  nagpur: [79.0882, 21.1458],
  chandigarh: [76.7794, 30.7333],
  kochi: [76.2673, 9.9312],
  noida: [77.391, 28.5355],
  gurugram: [77.0266, 28.4595],
  gurgaon: [77.0266, 28.4595],
  guwahati: [91.7362, 26.1445],
  varanasi: [82.9739, 25.3176],
  visakhapatnam: [83.2185, 17.6868],
  coimbatore: [76.9558, 11.0168],
  bhubaneswar: [85.8245, 20.2961],
  thiruvananthapuram: [76.9366, 8.5241],
  india: [78.9629, 20.5937],
  "san francisco": [-122.4194, 37.7749],
  "new york": [-74.006, 40.7128],
  boston: [-71.0589, 42.3601],
  denver: [-104.9903, 39.7392],
  chicago: [-87.6298, 41.8781],
  seattle: [-122.3321, 47.6062],
  london: [-0.1276, 51.5072],
  toronto: [-79.3832, 43.6532],
  sydney: [151.2093, -33.8688]
};

function hasValidCoordinates(coords) {
  if (!Array.isArray(coords) || coords.length !== 2) return false;
  const [lng, lat] = coords.map(Number);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
  if (lng === 0 && lat === 0) return false;
  return lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;
}

function lookupCityCoordinates(text = "") {
  const normalized = String(text).toLowerCase();
  const keys = Object.keys(CITY_COORDINATES).sort((a, b) => b.length - a.length);
  for (const city of keys) {
    const regex = new RegExp(`\\b${city.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (regex.test(normalized)) {
      return {
        city: city.replace(/\b\w/g, (c) => c.toUpperCase()),
        coordinates: [...CITY_COORDINATES[city]]
      };
    }
  }
  return null;
}

function parseLocation(input, existingCoords = null) {
  const raw = String(input || "").trim();
  if (!raw) {
    return {
      type: "Point",
      coordinates: hasValidCoordinates(existingCoords) ? existingCoords.map(Number) : [0, 0],
      address: "Not specified",
      rawText: ""
    };
  }

  let extracted = raw;
  // Preserve structured addresses (with commas/numbers); only extract from freeform prose.
  const looksStructured = raw.includes(",") || /\d/.test(raw) || raw.length <= 45;
  if (!looksStructured) {
    const match = raw.match(/\b(?:in|at|near)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})/);
    if (match && match[1]) {
      extracted = match[1].trim();
    }
  }

  const matchedCity = lookupCityCoordinates(extracted) || lookupCityCoordinates(raw);
  const coordinates = hasValidCoordinates(existingCoords)
    ? existingCoords.map(Number)
    : matchedCity
      ? matchedCity.coordinates
      : [0, 0];

  return {
    type: "Point",
    coordinates,
    address: extracted,
    rawText: raw,
    ...(matchedCity ? { city: matchedCity.city } : {})
  };
}

module.exports = {
  CITY_COORDINATES,
  hasValidCoordinates,
  lookupCityCoordinates,
  parseLocation
};
