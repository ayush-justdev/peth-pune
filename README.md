# PETH — Place Explainer for Transit & Heritage

> Audio-First, Grounded Multilingual Pune Metro Transit & Heritage Companion

[![TypeScript](https://img.shields.io/badge/TypeScript-React_19-111522?style=flat-square&labelColor=090B12&logo=typescript&logoColor=22D3EE)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Backend-Express_4-111522?style=flat-square&labelColor=090B12&color=8B5CF6)](https://expressjs.com/)
[![Google GenAI](https://img.shields.io/badge/SDK-%40google%2Fgenai-111522?style=flat-square&labelColor=090B12&color=22D3EE)](https://ai.google.dev/)
[![Vite](https://img.shields.io/badge/Build-Vite_8-111522?style=flat-square&labelColor=090B12&logo=vite&logoColor=8B5CF6)](https://vite.dev/)

---

## Overview

**PETH** is an experimental Pune Metro companion built for the **Build with Gemini: Pune Metro Hackathon Edition (Urban Mobility Track)**. Standard map and travel apps demand continuous screen attention, ignore short inter-station travel windows, break down inside underground tunnels, and present unverified summaries.

PETH models a commuter's journey across **Station**, **In-Train**, and **Exit** phases—calculating spoken word budgets from remaining station ETA, grounding answers with Google Search and Google Maps, and falling back to browser speech synthesis or pre-authored offline segment packs when connectivity drops.

---

## Key Features

### Implemented Capabilities
- **3-Mode Transit State Machine (`src/utils/transit.ts`):** Transitions between `station`, `in_train`, and `exit` views from browser `Geolocation.watchPosition` coordinates and speed (`>= 5 m/s` -> in-train, `< 2.5 m/s` within `120 m` -> station, destination reached `> 120 m` -> exit), gated within `15 km` of the metro corridor and overrideable inside `DemoLabDrawer`.
- **Multi-Line Pune Metro Dataset (`data/*.json`):**
  - **Pink Line (`PMR-L3`, Tier 1):** `23` stations (`19` operational + `4` closed pass-through stations) across `18` authored segments.
  - **Purple (`PMR-L1`), Aqua (`PMR-L2`), and Orange (`PMR-L4`):** Curated multi-line subsets totaling `41` stations, `25` segments, `69` offline multilingual `FactItem` entries (`data/packs.json`), and `5` Pune heritage landmarks (`data/landmarks.json`).
- **Latency-Aware Audio Pacing & Fallback Ladder:** Dynamically allocates spoken word counts using `SPEECH_RATES_WPS` and a `6 s` `CLOSING_RESERVE_SEC`; synthesizes WAV speech via `gemini-3.8-flash-lite-tts` with an in-memory `60`-item cache and `10`-minute 429 cooldown circuit breaker, falling back to browser `speechSynthesis` (`en`/`hi`) and large-caption offline segment cards.
- **Multilingual UI & Prompts (`src/utils/i18n.ts`, `prompts/pethPrompts.ts`):** Supports **English (`en`)**, **Hindi (`hi`)**, and **Marathi (`mr`)** with `tourist` (3–4 sentences) and `commuter` (single sentence under 18 words) modes.
- **Grounded Q&A, Window Frame Query & Receipts (`ReceiptsModal.tsx`):** Runs parallel Google Search and Google Maps grounding (`googleSearch` + `googleMaps`) returning clickable `SourceChip` citations, optional `getUserMedia` camera frame queries (`POST /api/query`), and side-by-side Grounded vs. Ungrounded comparison (`POST /api/receipts`).
- **Last-Mile Nearby Discovery (`POST /api/nearby`):** Uses a 3-step ladder: Google Places API (New) when `GOOGLE_PLACES_API_KEY` is configured -> Gemini Google Maps grounding -> curated fallback data.
- **Heritage Passport & Demo Lab:** Tracks visited stations in `localStorage`, logs outbound hop timings to refine return-leg pacing, and provides an indoor `DemoLabDrawer` simulator (mode overrides, speed presets, ETA slider, Offline/Tunnel toggles).

### Planned / Future Scope
- Expand Tier 2/3 lines (`PMR-L1`, `PMR-L2`, `PMR-L4`) from curated station subsets to full corridor coverage.
- Wire direct mode-switch controls in `StationModeView` and `InTrainModeView` outside `DemoLabDrawer`.

---

## Technology Stack

| Layer | Technology | Verified Source |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 | `package.json`, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react` |
| **Backend Server** | Node.js, Express 4, `tsx` | `server.ts` (API routes + Vite dev middleware or static `dist/` serving) |
| **AI & Grounding** | `@google/genai` `^3.7.0` | `gemini-4-hydrogen` (429 fallback: `gemini-3.1-flash-lite`), `gemini-3.8-flash-lite-tts` |
| **Maps & Places** | Google Search, Maps Grounding, Places API (New) | `server/geminiService.ts` |
| **Containerization** | Docker (`node:20-alpine`) | Multi-stage `Dockerfile` configured for Cloud Run (`PORT=8080`) |

---

## Project Architecture

```mermaid
flowchart TB
    subgraph Client["React 19 + TypeScript Client"]
        Intro["OpeningIntro\nCSS 3D + Web Audio Chime"]
        Views["StationModeView · InTrainModeView · ExitModeView"]
        Tools["ReceiptsModal · DemoLabDrawer · LandmarksAboutModal"]
        Engine["src/utils/transit.ts\nGPS/Speed State Machine & Word Budget Pacing"]
    end

    subgraph Server["Express Server (server.ts)"]
        API["REST API\n/api/health · /api/bootstrap · /api/narrate\n/api/tts · /api/query · /api/receipts · /api/nearby"]
        Service["server/geminiService.ts\n@google/genai + 60-item WAV Cache"]
        JSON["data/*.json\n41 Stations · 25 Segments · 69 Pack Facts"]
    end

    Intro --> Views
    Views <--> Engine
    Tools <--> Views
    Views --> API
    Tools --> API
    API --> JSON
    API --> Service
```

---

## Project Structure

```text
peth-pune/
├── server.ts                         # Express backend & Vite/static entry point (:3000 default)
├── server/
│   └── geminiService.ts              # Gemini narration, TTS, Search/Maps grounding & Places ladder
├── prompts/
│   └── pethPrompts.ts                # EN/HI/MR tourist & commuter prompt builders
├── data/
│   ├── stations.json                 # 23 Pink Line stations (19 operational + 4 pass-through)
│   ├── lines.json                    # 4 lines (PMR-L3, PMR-L1, PMR-L2, PMR-L4)
│   ├── segments.json                 # 25 authored inter-station segments
│   ├── packs.json                    # 25 offline multilingual fact packs (69 entries)
│   └── landmarks.json                # 5 Pune heritage landmarks
├── src/
│   ├── App.tsx                       # Application root, geolocation watcher & audio queue
│   ├── index.css                     # Tailwind CSS v4 styles & Puneri theme tokens
│   ├── components/                   # Station/InTrain/Exit views, DemoLabDrawer, ReceiptsModal, etc.
│   ├── types/peth.ts                 # TypeScript domain contracts
│   └── utils/                        # transit.ts, transit.test.ts (7 tests), i18n.ts
├── Dockerfile                        # Multi-stage node:20-alpine container (:8080)
├── .env.example                      # Environment variable template
└── package.json / vite.config.ts / tsconfig.json
```

---

## Installation and Setup

### Prerequisites
- **Node.js 20+** and **npm**
- A **Gemini API key** (`GEMINI_API_KEY`) for live narration, grounding, and TTS (optional if testing UI/offline packs only)

### Install & Configure
```bash
npm install
cp .env.example .env
```

Edit `.env`:
| Variable | Required | Description |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Yes (live AI) | Enables `/api/narrate`, `/api/tts`, `/api/query`, `/api/receipts` |
| `GOOGLE_PLACES_API_KEY` | No | Preferred source for `/api/nearby` before Maps grounding fallback |
| `PORT` | No | Express server port (defaults to `3000` in `server.ts`; `8080` in `Dockerfile`) |
| `APP_URL` | No | Public application URL metadata |

---

## Running the Project

### Development Mode
```bash
npm run dev
```
Open `http://localhost:3000/`.

### Production Build & Start
```bash
npm run build
npm start
```

### Typecheck & Unit Tests
```bash
npm run lint
npx tsx --test src/utils/transit.test.ts
```
*(Requires `npm install` first so `tsc`, `vite`, and `tsx` are available in `node_modules/.bin`.)*

---

## Current Status and Limitations

- **Status:** Hackathon prototype with full Pink Line dataset, 3-mode state machine, Search/Maps grounding, WAV TTS caching ladder, offline fact packs, and `DemoLabDrawer` simulator.
- **Limitations:**
  - `node_modules` is not committed; dependencies must be installed locally before running `lint`, `build`, or the `7` tests in `src/utils/transit.test.ts`.
  - `"clean": "rm -rf dist server.js"` in `package.json` uses POSIX syntax and requires Git Bash/WSL on Windows.
  - `bun.lock` remains alongside `package-lock.json` from prior tooling; `Dockerfile` and `npm` scripts use `package-lock.json`.
  - Without a valid `GEMINI_API_KEY`, live narration/TTS routes fall back to offline cached packs and deterministic data.

---

## Future Improvements

- Complete station-by-station segment coverage for Purple (`PMR-L1`), Aqua (`PMR-L2`), and proposed Orange (`PMR-L4`) corridors.
- Add a `"test"` script to `package.json` wiring `node --import tsx --test src/utils/transit.test.ts`.
- Pre-synthesize `closing_line` TTS audio slightly ahead of the `6 s` arrival threshold for smoother playback transitions.

---

## Author and Credits

- **Author:** Ayush Thakur ([`@ayush-justdev`](https://github.com/ayush-justdev))
- **Transit References:** Independent Pune Metro hackathon project inspired by Pune Metro corridors.

---

## License

No open-source `LICENSE` file is currently present in this repository.
