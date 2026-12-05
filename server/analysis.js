export const WEIGHTS = Object.freeze({
  shared_interests: 0.15,
  communication: 0.25,
  personal_values: 0.25,
  relationship_expectations: 0.25,
  personality_preferences: 0.10,
});

const communicationStyles = new Set([
  "Open and direct",
  "Gentle and reassuring",
  "Thoughtful and reflective",
  "Playful and light",
  "A little of everything",
]);
const profileFields = [
  ["name", 60],
  ["hobbies", 240],
  ["interests", 300],
  ["personality", 500],
  ["communicationDetails", 300],
  ["values", 300],
  ["expectations", 500],
];

export function validateProfiles(payload) {
  if (!payload || typeof payload !== "object" || !payload.personA || !payload.personB) {
    throw new Error("Please complete both profiles before continuing.");
  }
  for (const [personKey, label] of [["personA", "Person one"], ["personB", "Person two"]]) {
    const profile = payload[personKey];
    if (!profile || typeof profile !== "object") throw new Error(`${label}'s profile is missing.`);
    for (const [field, maxLength] of profileFields) {
      if (typeof profile[field] !== "string" || profile[field].length > maxLength) {
        throw new Error(`${label}'s ${field} field is invalid or too long.`);
      }
    }
    if (!profile.name.trim()) throw new Error(`Please enter a name or nickname for ${label.toLowerCase()}.`);
    if (profile.age !== "" && (!/^\d{1,3}$/.test(String(profile.age)) || Number(profile.age) < 13 || Number(profile.age) > 120)) {
      throw new Error(`${label}'s age must be between 13 and 120, or left blank.`);
    }
    if (!communicationStyles.has(profile.communicationStyle)) {
      throw new Error(`${label}'s communication style is invalid.`);
    }
    if (profile.consent !== true) throw new Error(`Both people must consent before the analysis can run. Please check ${label.toLowerCase()}'s consent.`);
  }
  return payload;
}

export function validateAiResponse(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("The AI returned an invalid response.");
  const requiredText = ["overall_explanation"];
  for (const key of requiredText) {
    if (typeof value[key] !== "string" || !value[key].trim() || value[key].length > 1600) {
      throw new Error("The AI response is missing a valid explanation.");
    }
  }
  if (!value.dimensions || typeof value.dimensions !== "object" || Array.isArray(value.dimensions)) {
    throw new Error("The AI response is missing compatibility dimensions.");
  }
  for (const key of Object.keys(WEIGHTS)) {
    const score = value.dimensions[key];
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      throw new Error(`The AI response has an invalid score for ${key}.`);
    }
  }
  const arrays = ["strengths", "differences", "suggestions", "missing_information"];
  for (const key of arrays) {
    if (!Array.isArray(value[key]) || value[key].length > 8 || value[key].some((item) => typeof item !== "string" || !item.trim() || item.length > 350)) {
      throw new Error(`The AI response has an invalid ${key} list.`);
    }
  }
  return {
    overall_explanation: value.overall_explanation.trim(),
    dimensions: Object.fromEntries(Object.keys(WEIGHTS).map((key) => [key, value.dimensions[key]])),
    strengths: value.strengths.map((item) => item.trim()),
    differences: value.differences.map((item) => item.trim()),
    suggestions: value.suggestions.map((item) => item.trim()),
    missing_information: value.missing_information.map((item) => item.trim()),
  };
}

export function calculateScore(dimensions) {
  return Math.round(Object.entries(WEIGHTS).reduce((total, [key, weight]) => total + dimensions[key] * weight, 0));
}

function tokens(value) {
  return new Set(String(value || "").toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2));
}

function overlapScore(left, right) {
  const a = tokens(left);
  const b = tokens(right);
  if (!a.size || !b.size) return 50;
  const shared = [...a].filter((word) => b.has(word)).length;
  const union = new Set([...a, ...b]).size;
  return Math.round(35 + (shared / union) * 65);
}

export function buildDemoAnalysis({ personA, personB }) {
  const communication = personA.communicationStyle === personB.communicationStyle ? 75 : 58;
  const dimensions = {
    shared_interests: overlapScore(`${personA.hobbies} ${personA.interests}`, `${personB.hobbies} ${personB.interests}`),
    communication: personA.communicationDetails && personB.communicationDetails
      ? overlapScore(personA.communicationDetails, personB.communicationDetails)
      : communication,
    personal_values: overlapScore(personA.values, personB.values),
    relationship_expectations: overlapScore(personA.expectations, personB.expectations),
    personality_preferences: overlapScore(personA.personality, personB.personality),
  };
  const bothHave = (key) => Boolean(personA[key]?.trim() && personB[key]?.trim());
  const missing = [];
  if (!personA.hobbies && !personA.interests || !personB.hobbies && !personB.interests) missing.push("Shared interests are based on limited information.");
  if (!bothHave("communicationDetails")) missing.push("More detail about communication preferences could help.");
  if (!bothHave("values")) missing.push("One or both people left personal values blank.");
  if (!bothHave("expectations")) missing.push("One or both people left relationship expectations blank.");
  if (!bothHave("personality")) missing.push("One or both people left personality descriptions blank.");
  return {
    overall_score: calculateScore(dimensions),
    overall_explanation: "This clearly labelled demo compares overlapping words and selected communication styles. It is a simple illustration of the scoring experience—not an AI interpretation or a measure of how well a relationship will work.",
    dimensions,
    strengths: ["Use these estimates as conversation starters; shared words don't necessarily mean shared meaning."],
    differences: ["Different descriptions or interests are not incompatibilities—they may simply reflect different perspectives."],
    suggestions: ["Ask each other which values or expectations feel most important, and what they mean in everyday life."],
    missing_information: missing,
    mode: "demo",
  };
}

export function parseGeminiResponse(body) {
  const text = body?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!text) throw new Error("The AI service returned an empty response. Please try again.");
  const json = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("The AI service returned unreadable analysis. Please try again.");
  }
  return validateAiResponse(parsed);
}

export function sanitizeGeminiError(body, apiKey = "") {
  let safeBody = String(body ?? "");
  if (apiKey) safeBody = safeBody.split(apiKey).join("[REDACTED]");
  return safeBody
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]")
    .replace(/(["']?(?:api[_-]?key|authorization)["']?\s*[:=]\s*["']?)[^"',\s}]+/gi, "$1[REDACTED]")
    .slice(0, 2000);
}
