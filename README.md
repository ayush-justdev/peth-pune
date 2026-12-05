# PETH — Place Explainer for Transit & Heritage

**Build with Gemini: Pune Metro Hackathon Edition (Urban Mobility Track)**

PETH turns the Pune Metro window into an audio-first, hands-free, source-verified transit and heritage tour in **English**, **Hindi (हिन्दी)**, and **Marathi (मराठी)**—paced dynamically to finish right as the train arrives at the next stop, grounded with **Google Search** and **Google Maps**, and complete with side-by-side **Receipts** comparing Grounded vs. Ungrounded outputs.

## Key Capabilities

- **3-Mode State Machine:** Seamless transitions across **Station**, **In-Train**, and **Exit ("Around [Station]")** modes via GPS + speed telemetry with manual override buttons on every transition.
- **Line 3 Pink Line First + Multi-Line Support:** Consumes `data/stations.json` (all 23 Pink Line stations: 19 operational stops + 4 pass-through anchors at Baner Gaon, Baner-Pashan Link Road, Bhosale Nagar (RBI), and Shivajinagar) plus Purple Line (with Tunnel Mode), Aqua Line, and Tier 3 Orange Line.
- **Latency-Aware Audio Pacing & Fallback Ladder:** Computes dynamic word budgets per language, streams sentence-by-sentence TTS via Gemini (`gemini-3.8-flash-lite-tts`), pre-caches every segment's closing arrival announcement, and drops cleanly to cached large-caption offline mode when signal disappears.
- **Receipts & Single-Frame Window Query:** Compare Grounded (Search + Maps citations) vs. Ungrounded responses side-by-side, or snap a single window frame to ask about what you see.
- **Demo Lab Simulator:** Built-in judge simulator for indoors testing (mode overrides, speed & ETA scrubbing, pass-through triggers, Tunnel Mode, and Offline signal drop).

## Local Development

```bash
npm install
cp .env.example .env
# Add GEMINI_API_KEY (and optional GOOGLE_PLACES_API_KEY) to .env
npm run dev
```

## Deploy to Google Cloud Run

```bash
gcloud run deploy peth-pune-metro \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars="GEMINI_API_KEY=YOUR_GEMINI_API_KEY,GOOGLE_PLACES_API_KEY=YOUR_PLACES_KEY"
```

---
*Data and map references: Maha-Metro, PMC. PETH is an independent hackathon project.*
