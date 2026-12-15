<div align="center">

<img src="assets/banner-peth-pune.svg" alt="PETH — Place Explainer for Transit &amp; Heritage (Pune Metro Edition)" width="100%" />

<br /><br />

[![React 19 + TS](https://img.shields.io/badge/Frontend-React_19_%2B_TypeScript-111522?style=flat-square&labelColor=090B12&logo=typescript&logoColor=8B5CF6)](https://www.typescriptlang.org/)
[![Express 4](https://img.shields.io/badge/Server-Express_4-111522?style=flat-square&labelColor=090B12&color=8B5CF6)](https://expressjs.com/)
[![Google GenAI](https://img.shields.io/badge/AI-%40google%2Fgenai-111522?style=flat-square&labelColor=090B12&color=22D3EE)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Container-Node_20_Alpine-111522?style=flat-square&labelColor=090B12&logo=docker&logoColor=22D3EE)](Dockerfile)

<p>
  <a href="#how-the-journey-works">Operating Modes</a> &nbsp;&middot;&nbsp;
  <a href="#audio-pacing-and-grounding-engine">AI &amp; Pacing</a> &nbsp;&middot;&nbsp;
  <a href="#verified-pune-metro-dataset">Metro Dataset</a> &nbsp;&middot;&nbsp;
  <a href="#architecture-and-endpoints">Architecture</a> &nbsp;&middot;&nbsp;
  <a href="#quickstart-and-configuration">Quickstart</a>
</p>

</div>

---

**PETH** (*Place Explainer for Transit & Heritage*) turns a Pune Metro commute into an **audio-first, hands-free, source-verified transit tour**. Built for the **Build with Gemini: Pune Metro Hackathon Edition (Urban Mobility Track)**, it replaces screen-heavy travel apps with spoken narration timed dynamically to inter-station arrival windows, grounded in **Google Search** and **Google Maps**, and resilient inside underground tunnels.

---

## How the Journey Works

<div align="center">
  <img src="assets/modes-peth-pune.svg" alt="PETH Three Operating Modes: Station Mode, In-Train Mode, Exit Mode" width="100%" />
</div>

- **Corridor State Machine (`src/utils/transit.ts`):** Transitions automatically from browser `Geolocation.watchPosition` velocity and distance within a `15 km` Pune Metro corridor snap gate (`>= 5 m/s` &rarr; **In-Train**, `< 2.5 m/s` within `120 m` &rarr; **Station**, destination exit `> 120 m` &rarr; **Exit**), or interactively via the indoor `DemoLabDrawer` simulator (mode overrides, speed presets, ETA slider, Offline & Tunnel switches).
- **Trilingual Ride Experience (`src/utils/i18n.ts`, `prompts/pethPrompts.ts`):** Complete UI strings, station catalogs, and Devanagari prompt rules across **English (`en`)**, **Hindi (`hi`)**, and **Marathi (`mr`)**, pairing `tourist` (`3–4` sentences) and `commuter` (`< 18` words) personas with a persistent `localStorage` Heritage Passport.

---

## Audio Pacing and Grounding Engine

| Subsystem | Actual Implementation | Verified Mechanism |
| :--- | :--- | :--- |
| **Latency-Aware Speech Budgeting** | Matches spoken script length to live station ETA | Calculates word budgets from `SPEECH_RATES_WPS` while reserving a `6 s` `CLOSING_RESERVE_SEC` buffer for `closing_line` synthesis |
| **TTS + Offline Fallback Ladder** | Never goes silent on quota limits or tunnels | Uses `gemini-3.8-flash-lite-tts` (`audio/wav`, `60`-clip cache, `10 m` 429 circuit breaker) &rarr; browser `speechSynthesis` (`en`/`hi`) &rarr; offline `packs.json` captions |
| **Window Q&A & Receipts Verifier** | Verifies claims against web & geographic sources | Fires parallel `googleSearch` + `googleMaps` grounding (`latLng`), optional `getUserMedia` camera frame capture (`/api/query`), and Grounded vs. Ungrounded comparisons (`ReceiptsModal.tsx`) |
| **3-Step Last-Mile Exit Search** | Surfaces nearby stops on arrival (`/api/nearby`) | Queries Google Places API (New) if `GOOGLE_PLACES_API_KEY` is configured &rarr; Gemini Google Maps grounding &rarr; `CURATED_NEARBY_BY_CATEGORY` |

---

## Verified Pune Metro Dataset

Inspecting `data/*.json` confirms **41 stations** across **4 lines**, **25 authored inter-station segments**, **69 multilingual pack facts**, and **5 heritage landmark profiles**:

| Corridor | Code | Tier | Dataset Scope (`data/*.json`) | Notes |
| :--- | :--- | :---: | :--- | :--- |
| **Pink Line** | `PMR-L3` | Tier 1 | **23** stations (`19` operational + `4` closed pass-throughs) &middot; **18** segments | Full authored corridor coverage (`stations.json`) |
| **Purple Line** | `PMR-L1` | Tier 2 | **7**-station subset &middot; **4** segments | Covers underground corridor stops (`lines.json`) |
| **Aqua Line** | `PMR-L2` | Tier 2 | **7**-station subset &middot; **3** segments | Core interchange subset (`lines.json`) |
| **Orange Line** | `PMR-L4` | Tier 3 | **4** proposed stations &middot; **0** segments | Routed via live-grounded fallback (`LIVE-*`) |

---

## Architecture and Endpoints

```mermaid
flowchart TB
    subgraph Client["React 19 + TypeScript Client"]
        Intro["OpeningIntro\nCSS 3D Arrival + Web Audio Chime"]
        Views["StationModeView · InTrainModeView · ExitModeView"]
        Tools["ReceiptsModal · DemoLabDrawer · LandmarksAboutModal"]
        Engine["src/utils/transit.ts\nState Machine · Hop Telemetry · Word Budgets"]
    end

    subgraph Server["Express 4 Server (server.ts)"]
        API["GET /api/health · /api/bootstrap\nPOST /api/narrate · /api/tts · /api/query\nPOST /api/receipts · /api/nearby"]
        Service["server/geminiService.ts\ngemini-4-hydrogen (fallback: gemini-3.1-flash-lite)\ngemini-3.8-flash-lite-tts + Places API Ladder"]
        JSON["data/*.json\nstations · lines · segments · packs · landmarks"]
    end

    Intro --> Views
    Views <--> Engine
    Tools <--> Views
    Views --> API
    Tools --> API
    API --> JSON
    API --> Service
```

### Technology Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, custom Puneri SVG motifs.
- **Backend & AI:** Node.js 20, Express 4, `tsx`, `@google/genai` `^3.7.0` (`gemini-4-hydrogen`, `gemini-3.1-flash-lite` fallback on `429`, `gemini-3.8-flash-lite-tts`), Web Speech / Web Audio APIs.
- **Container:** Multi-stage `node:20-alpine` `Dockerfile` (Cloud Run ready on `PORT=8080`).

---

## Quickstart and Configuration

```bash
npm install
cp .env.example .env
npm run dev      # Dev server at http://localhost:3000/ (Vite middleware + Express)
```

<details>
<summary><strong>Production Build, Tests, Environment Variables &amp; File Tree</strong></summary>
<br />

| Variable | Required | Default / Behavior |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Yes (live AI) | Required for `/api/narrate`, `/api/tts`, `/api/query`, `/api/receipts` |
| `GOOGLE_PLACES_API_KEY` | No | Prioritized by `/api/nearby` before Maps grounding & curated fallback |
| `PORT` | No | Defaults to `3000` in `server.ts`; `8080` in `Dockerfile` |
| `APP_URL` | No | Public URL metadata |

```bash
npm run build                             # Builds static bundle into dist/
npm start                                 # Runs production Express server
npm run lint                              # Runs tsc --noEmit
npx tsx --test src/utils/transit.test.ts  # Executes 7 transit state/math unit tests
```

```text
peth-pune/
├── assets/          # Hero banner & 3-mode SVG flow
├── data/            # stations.json, lines.json, segments.json, packs.json, landmarks.json
├── prompts/         # pethPrompts.ts (en/hi/mr tourist & commuter prompts)
├── server/          # geminiService.ts
├── server.ts        # Express server & Vite integration
├── src/             # App.tsx, components/, types/peth.ts, utils/{transit,transit.test,i18n}.ts
└── Dockerfile / .env.example / package.json
```

</details>

---

## Limitations, Roadmap & Credits

- **Current Constraints:** `node_modules` is not committed (install dependencies before running `lint`, `build`, or `transit.test.ts`); `"clean": "rm -rf dist server.js"` in `package.json` requires a POSIX shell on Windows; both `package-lock.json` (used by `Dockerfile`) and `bun.lock` exist in VCS; without `GEMINI_API_KEY`, live narration/TTS degrade to offline packs.
- **Planned Scope:** Author complete station-by-station segments for `PMR-L1`, `PMR-L2`, and `PMR-L4`; add a `"test"` script to `package.json`; add direct mode switches outside `DemoLabDrawer`; pre-synthesize `closing_line` TTS clips ahead of the `6 s` reserve trigger.
- **Author & License:** Ayush Thakur ([`@ayush-justdev`](https://github.com/ayush-justdev)). No open-source `LICENSE` file is currently present in this repository.
