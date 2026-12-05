import express from "express";
import dotenv from "dotenv";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildDemoAnalysis,
  calculateScore,
  parseGeminiResponse,
  sanitizeGeminiError,
  validateProfiles
} from "./analysis.js";

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(serverDirectory, "../.env")
});

const app = express();
const port = Number(process.env.PORT || 3001);

const model =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const distPath = path.resolve(serverDirectory, "../dist");

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

// Server status
app.get("/api/status", (_request, response) => {
  response.json({
    mode: process.env.GEMINI_API_KEY ? "ai" : "demo"
  });
});

// Analyze compatibility
app.post("/api/analyze", async (request, response) => {

  console.log("RESHMA: Analyze request received");

  let profiles;

  try {
    profiles = validateProfiles(request.body);
    console.log("RESHMA: Profile validation successful");
  } catch (error) {
    console.error("RESHMA: Profile validation failed:", error.message);

    return response.status(400).json({
      error: error.message
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    console.log("RESHMA: API key missing. Using demo mode");

    return response.json(buildDemoAnalysis(profiles));
  }

  try {

    const prompt = [
      "You are RESHMA, a careful relationship self-reflection assistant. Analyze only the voluntarily shared profiles below.",
      "Do not infer feelings, judge either person, make predictions, or claim scientific validity. Do not treat differences as flaws.",
      "Return only a JSON object with exactly these fields: overall_explanation (string), dimensions (object with integer fields shared_interests, communication, personal_values, relationship_expectations, personality_preferences, each 0 to 100), strengths (array of strings), differences (array of strings), suggestions (array of strings), missing_information (array of strings).",
      "Be specific but kind. Keep each array to at most 5 concise items. Identify missing evidence explicitly. If a dimension lacks enough information, assign 50 as a neutral midpoint and mention the limitation in missing_information. A score reflects only the supplied descriptions, not love, worth, or relationship success.",

      `PERSON ONE: ${JSON.stringify(
        Object.fromEntries(
          Object.entries(profiles.personA).filter(
            ([key]) => !["name", "age", "consent"].includes(key)
          )
        )
      )}`,

      `PERSON TWO: ${JSON.stringify(
        Object.fromEntries(
          Object.entries(profiles.personB).filter(
            ([key]) => !["name", "age", "consent"].includes(key)
          )
        )
      )}`
    ].join("\n\n");

    const endpoint =
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    console.log("RESHMA: Calling Gemini model:", model);

    const result = await fetch(endpoint, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY
      },

      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],

        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.35
        }
      }),

      signal: AbortSignal.timeout(30000)
    });

    console.log(
      "RESHMA: Gemini HTTP status:",
      result.status
    );

    if (!result.ok) {

      const errorBody = sanitizeGeminiError(
        await result.text(),
        process.env.GEMINI_API_KEY
      );

      console.error(
        `RESHMA: Gemini request failed with HTTP ${result.status}: ${errorBody}`
      );

      return response.status(502).json({
        error: "The AI service is temporarily unavailable. Please try again shortly."
      });
    }

    const geminiData = await result.json();

    console.log("RESHMA: Gemini response received successfully");

    const structured = parseGeminiResponse(geminiData);

    return response.json({
      ...structured,
      overall_score: calculateScore(structured.dimensions),
      mode: "ai"
    });

  } catch (error) {

    console.error(
      "RESHMA: Analysis request failed:",
      sanitizeGeminiError(
        error.message,
        process.env.GEMINI_API_KEY
      )
    );

    return response.status(502).json({
      error:
        error.name === "TimeoutError"
          ? "The analysis took too long. Please try again."
          : "We couldn't complete the analysis. Please try again."
    });
  }
});

// Serve React frontend
if (existsSync(path.join(distPath, "index.html"))) {
  app.use(express.static(distPath));
}

// Error handler
app.use((error, _request, response, _next) => {

  if (error instanceof SyntaxError && "body" in error) {
    return response.status(400).json({
      error: "Please submit valid form data."
    });
  }

  if (error?.type === "entity.too.large") {
    return response.status(413).json({
      error: "The submitted profiles are too large. Please shorten your answers."
    });
  }

  console.error(
    "RESHMA: Unexpected server error:",
    error.message
  );

  return response.status(500).json({
    error: "Something went wrong on our end. Please try again."
  });
});

// Start server
app.listen(port, "0.0.0.0", () => {
  console.log(`RESHMA API listening on port ${port}`);
});
