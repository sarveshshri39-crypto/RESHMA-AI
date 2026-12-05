import test from "node:test";
import assert from "node:assert/strict";
import { buildDemoAnalysis, calculateScore, parseGeminiResponse, sanitizeGeminiError, validateAiResponse, validateProfiles } from "./analysis.js";

const profile = (overrides = {}) => ({
  name: "Alex",
  age: "",
  hobbies: "",
  interests: "",
  personality: "",
  communicationStyle: "A little of everything",
  communicationDetails: "",
  values: "",
  expectations: "",
  consent: true,
  ...overrides,
});
const profiles = { personA: profile(), personB: profile({ name: "Sam" }) };
const validAnalysis = {
  overall_explanation: "A considerate explanation.",
  dimensions: { shared_interests: 80, communication: 75, personal_values: 70, relationship_expectations: 65, personality_preferences: 60 },
  strengths: ["Curiosity"],
  differences: ["Different routines"],
  suggestions: ["Talk about routines"],
  missing_information: [],
};

test("validates both names and requires both participants' consent", () => {
  assert.equal(validateProfiles(profiles), profiles);
  assert.throws(() => validateProfiles({ ...profiles, personA: profile({ consent: false }) }), /Both people must consent/);
  assert.throws(() => validateProfiles({ ...profiles, personB: profile({ name: " " }) }), /enter a name/);
  assert.throws(() => validateProfiles({ ...profiles, personA: profile({ age: "12" }) }), /age must be between/);
});

test("calculates a deterministic weighted score from validated dimensions", () => {
  assert.equal(calculateScore(validAnalysis.dimensions), 71);
  assert.equal(calculateScore({ shared_interests: 100, communication: 100, personal_values: 100, relationship_expectations: 100, personality_preferences: 100 }), 100);
});

test("rejects malformed or out-of-range AI responses", () => {
  assert.throws(() => validateAiResponse({ ...validAnalysis, dimensions: { ...validAnalysis.dimensions, communication: 101 } }), /invalid score/);
  assert.throws(() => validateAiResponse({ ...validAnalysis, strengths: "not an array" }), /invalid strengths/);
  assert.throws(() => parseGeminiResponse({ candidates: [{ content: { parts: [{ text: "not JSON" }] } }] }), /unreadable analysis/);
});

test("parses structured Gemini JSON and ignores untrusted overall score fields", () => {
  const parsed = parseGeminiResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...validAnalysis, overall_score: 1 }) }] } }] });
  assert.equal(parsed.dimensions.communication, 75);
  assert.equal("overall_score" in parsed, false);
});

test("demo mode is explicitly labelled and reports missing information", () => {
  const result = buildDemoAnalysis(profiles);
  assert.equal(result.mode, "demo");
  assert.ok(result.missing_information.length > 0);
  assert.match(result.overall_explanation, /not an AI interpretation/i);
});

test("redacts API keys from logged Gemini error bodies", () => {
  const secret = "sample-secret-value";
  assert.equal(sanitizeGeminiError(`Error mentions ${secret}`, secret), "Error mentions [REDACTED]");
  assert.equal(sanitizeGeminiError('{"api_key":"another-secret","message":"failed"}'), '{"api_key":"[REDACTED]","message":"failed"}');
});
