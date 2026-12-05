# RESHMA AI

A responsive relationship self-reflection app. Two people can voluntarily share profile details, review a transparent compatibility score, and use the analysis as a conversation starter. This is an entertainment tool, not a scientific predictor or a measure of love or personal worth.

## Project structure

- `src/` — React + TypeScript frontend and responsive styling
- `server/` — Express API, Gemini integration, deterministic scoring, and Node tests
- `index.html`, `vite.config.ts` — Vite app shell and local API proxy
- `.env.example` — server configuration template

The API is stateless and does not persist profile submissions. It can be extended with Firebase later without coupling the initial analysis flow to a database.

## Requirements and installation

- Node.js 20 or newer
- npm

Install dependencies:

```sh
npm install
```

## Environment variables and Gemini setup

Copy `.env.example` to `.env` and set a Gemini API key:

```env
GEMINI_API_KEY=your-server-side-key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001
```

The server reads the key only from its environment; it is never included in the frontend bundle. Keep `.env` private. When `GEMINI_API_KEY` is absent, RESHMA uses a clearly labelled, rule-based demo mode and does not pretend a real AI analysis occurred.

Gemini receives the profile descriptions and preferences to generate structured JSON. Names, ages, and consent flags are excluded from the AI request. The server validates every required field and dimension score, rejects malformed responses, and calculates the final score itself using fixed weights: shared interests 15%, communication 25%, personal values 25%, relationship expectations 25%, and personality preferences 10%. An unsupported dimension uses a neutral midpoint in the model prompt; missing information is reported in the results.

## Run locally

Start the Vite frontend and API server together:

```sh
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The Vite development server proxies `/api` requests to the Express API on port 3001.

For a production build:

```sh
npm run build
npm start
```

`npm start` serves the API and, when `dist/` exists, the built frontend from the same origin.

## Tests

```sh
npm test
```

Tests cover profile validation and consent, deterministic score calculation, malformed AI responses, Gemini JSON parsing, and demo-mode labeling/missing information. Configure a Gemini key and use the form to verify live connectivity; do not use production profiles for connectivity tests.

## Deployment

Deploy to a Node.js host that supports server-side environment variables and outbound HTTPS requests. Build the frontend as part of deployment, then run `npm start` to serve the frontend and API together. Configure `GEMINI_API_KEY`, `GEMINI_MODEL` (optional), and `PORT` in the hosting provider's secret/environment settings. Use HTTPS, review the AI provider's data-handling terms, and never put the API key in client-side environment variables.

## Privacy and consent

Both people must consent to this one-time analysis. Avoid sensitive details and private conversations. Submitted profiles are processed in memory and aren't stored by this application. Gemini and the hosting provider may process request data under their own privacy and retention policies; review those before enabling AI use.
