import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  generateSegmentNarration,
  runGroundedQuery,
  runReceiptsComparison,
  searchNearbyPlaces,
  synthesizeSpeechSentence,
} from './server/geminiService';
import type {
  BootstrapPayload,
  FactItem,
  LanguageCode,
  LineDefinition,
  ModeDepth,
  SegmentRecord,
  StationRecord,
} from './src/types/peth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');

function readJsonFile<T>(filename: string): T {
  const fullPath = path.resolve(DATA_DIR, filename);
  if (!fullPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
}

function loadBootstrapData(): BootstrapPayload {
  const stationsRaw = readJsonFile<{
    metadata: { corridor: string; version: string; attribution: string };
    stations: Array<Record<string, unknown>>;
  }>('stations.json');

  const linesRaw = readJsonFile<{
    lines: Array<{
      line_id: string;
      name: string;
      short_name: string;
      marathi_name: string;
      hindi_name: string;
      color: string;
      tier: 1 | 2 | 3;
      tier_label: string;
      corridor: string;
      total_ride_minutes: number;
      elevated_or_underground: 'elevated' | 'underground' | 'mixed';
      operational_station_ids?: string[];
      closed_pass_through_ids?: string[];
      interchange_hubs?: Record<string, string[]>;
      stations?: Array<Record<string, unknown>>;
    }>;
  }>('lines.json');

  const segmentsRaw = readJsonFile<{ segments: SegmentRecord[] }>('segments.json');
  const landmarksRaw = readJsonFile<{ landmarks: BootstrapPayload['landmarks'] }>('landmarks.json');
  const packsRaw = readJsonFile<{ packs: Record<string, FactItem[]> }>('packs.json');

  const pinkLine = linesRaw.lines.find((l) => l.line_id === 'PMR-L3');
  const operationalPinkSet = new Set(pinkLine?.operational_station_ids ?? []);
  const closedPinkSet = new Set(pinkLine?.closed_pass_through_ids ?? []);

  const enrichedStations: StationRecord[] = [];

  // Enrich all 23 Pink Line stations from data/stations.json
  for (const s of stationsRaw.stations) {
    const id = String(s.station_id);
    const interchanges = pinkLine?.interchange_hubs?.[id] ?? ['PMR-L3'];
    enrichedStations.push({
      station_id: id,
      line_id: 'PMR-L3',
      english_name: String(s.english_name),
      marathi_name: String(s.marathi_name),
      hindi_name: String(s.hindi_name),
      station_lat: Number(s.station_lat),
      station_lng: Number(s.station_lng),
      station_url: String(s.station_url),
      station_place_id: s.station_place_id ? String(s.station_place_id) : undefined,
      station_plus_code: s.station_plus_code ? String(s.station_plus_code) : undefined,
      landmark_name: String(s.landmark_name),
      landmark_lat: s.landmark_lat ? Number(s.landmark_lat) : undefined,
      landmark_lng: s.landmark_lng ? Number(s.landmark_lng) : undefined,
      landmark_url: String(s.landmark_url),
      landmark_place_id: s.landmark_place_id ? String(s.landmark_place_id) : undefined,
      station_verification_status:
        (s.station_verification_status as StationRecord['station_verification_status']) ||
        'verified',
      landmark_verification_status:
        (s.landmark_verification_status as StationRecord['landmark_verification_status']) ||
        'verified',
      first_pass_evidence: s.first_pass_evidence ? String(s.first_pass_evidence) : undefined,
      second_pass_evidence: s.second_pass_evidence ? String(s.second_pass_evidence) : undefined,
      notes: s.notes ? String(s.notes) : undefined,
      station_coordinate_source: s.station_coordinate_source
        ? String(s.station_coordinate_source)
        : undefined,
      landmark_coordinate_source: s.landmark_coordinate_source
        ? String(s.landmark_coordinate_source)
        : undefined,
      is_operational: operationalPinkSet.has(id),
      is_pass_through: closedPinkSet.has(id),
      elevated_or_underground: 'elevated',
      interchange_lines: interchanges,
      tier: 1,
    });
  }

  // Add Tier 2 & Tier 3 stations from Purple, Aqua, Orange lines
  const lines: LineDefinition[] = [];
  for (const l of linesRaw.lines) {
    const opIds = l.operational_station_ids ?? (l.stations ?? []).map((st) => String(st.station_id));
    lines.push({
      line_id: l.line_id,
      name: l.name,
      short_name: l.short_name,
      marathi_name: l.marathi_name,
      hindi_name: l.hindi_name,
      color: l.color,
      tier: l.tier,
      tier_label: l.tier_label,
      corridor: l.corridor,
      total_ride_minutes: l.total_ride_minutes,
      elevated_or_underground: l.elevated_or_underground,
      operational_station_ids: opIds,
      closed_pass_through_ids: l.closed_pass_through_ids ?? [],
    });

    if (l.line_id !== 'PMR-L3' && Array.isArray(l.stations)) {
      for (const st of l.stations) {
        const tier = (Number(st.tier) as 1 | 2 | 3) || l.tier;
        enrichedStations.push({
          station_id: String(st.station_id),
          line_id: l.line_id,
          english_name: String(st.english_name),
          marathi_name: String(st.marathi_name),
          hindi_name: String(st.hindi_name),
          station_lat: Number(st.station_lat),
          station_lng: Number(st.station_lng),
          station_url: String(st.station_url),
          landmark_name: String(st.landmark_name),
          landmark_url: String(st.landmark_url),
          station_verification_status:
            (st.station_verification_status as StationRecord['station_verification_status']) ||
            (tier === 3 ? 'live_grounded' : 'verified'),
          notes:
            tier === 3
              ? 'Live-grounded, not pre-verified — PETH queries live Search & Maps for this stop.'
              : `${l.name} core interchange corridor station.`,
          is_operational: true,
          is_pass_through: false,
          elevated_or_underground:
            st.elevated_or_underground === 'underground' ? 'underground' : 'elevated',
          interchange_lines: Array.isArray(st.interchange_lines)
            ? (st.interchange_lines as string[])
            : [l.line_id],
          tier,
        });
      }
    }
  }

  return {
    metadata: stationsRaw.metadata,
    lines,
    stations: enrichedStations,
    segments: segmentsRaw.segments,
    landmarks: landmarksRaw.landmarks,
    packs: packsRaw.packs,
  };
}

const BOOTSTRAP = loadBootstrapData();
const VALID_LANGS = new Set<LanguageCode>(['en', 'hi', 'mr']);
const VALID_DEPTHS = new Set<ModeDepth>(['tourist', 'commuter']);

function sanitizeLang(val: unknown): LanguageCode {
  return VALID_LANGS.has(val as LanguageCode) ? (val as LanguageCode) : 'en';
}

function sanitizeDepth(val: unknown): ModeDepth {
  return VALID_DEPTHS.has(val as ModeDepth) ? (val as ModeDepth) : 'tourist';
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/bootstrap', (_req, res) => {
    res.json(BOOTSTRAP);
  });

  app.post('/api/narrate', async (req, res) => {
    try {
      const body = req.body ?? {};
      const segmentId = typeof body.segmentId === 'string' ? body.segmentId.slice(0, 64) : '';
      const direction = body.direction === 'inbound' ? 'inbound' : 'outbound';
      const language = sanitizeLang(body.language);
      const modeDepth = sanitizeDepth(body.modeDepth);
      const etaSeconds = Math.min(600, Math.max(8, Number(body.etaSeconds) || 45));
      const wordBudget =
        typeof body.wordBudget === 'number' && Number.isFinite(body.wordBudget)
          ? Math.min(250, Math.max(12, Math.floor(body.wordBudget)))
          : undefined;

      const segment = BOOTSTRAP.segments.find((s) => s.segment_id === segmentId);
      const nextStationId =
        typeof body.nextStationId === 'string'
          ? body.nextStationId
          : direction === 'outbound'
            ? segment?.to_station_id
            : segment?.from_station_id;

      const nextStation = BOOTSTRAP.stations.find((s) => s.station_id === nextStationId);
      const serverFactPack = BOOTSTRAP.packs[segmentId] ?? [];
      const factPack =
        serverFactPack.length > 0
          ? serverFactPack
          : Array.isArray(body.factPack)
            ? (body.factPack as FactItem[]).slice(0, 5)
            : [];

      const result = await generateSegmentNarration({
        segmentId: segmentId || 'LIVE-SEG',
        direction,
        language,
        etaSeconds,
        wordBudget,
        modeDepth,
        nextStationName:
          language === 'mr'
            ? nextStation?.marathi_name || nextStation?.english_name || 'Next Stop'
            : language === 'hi'
              ? nextStation?.hindi_name || nextStation?.english_name || 'Next Stop'
              : nextStation?.english_name || 'Next Stop',
        nextStationLandmark: nextStation?.landmark_name,
        isInterchange: (nextStation?.interchange_lines?.length ?? 0) >= 3,
        isLiveGroundedTier3: nextStation?.tier === 3,
        factPack,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Narration failed' });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const body = req.body ?? {};
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 600) : '';
      if (!text) {
        res.status(400).json({ error: 'text is required' });
        return;
      }
      const language = sanitizeLang(body.language);
      const result = await synthesizeSpeechSentence({ text, language });
      res.json(result);
    } catch (err) {
      res.json({ fallback: 'text-only', reason: (err as Error).message });
    }
  });

  app.post('/api/query', async (req, res) => {
    try {
      const body = req.body ?? {};
      const query = typeof body.query === 'string' ? body.query.trim().slice(0, 400) : '';
      if (!query) {
        res.status(400).json({ error: 'Please enter a question about Pune or this stop.' });
        return;
      }

      const language = sanitizeLang(body.language);
      const station = BOOTSTRAP.stations.find((s) => s.station_id === body.stationId);
      // Ephemeral coordinates only — never logged or stored to disk
      const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : station?.station_lat;
      const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? body.lng : station?.station_lng;

      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;
      if (typeof body.imageBase64 === 'string' && body.imageBase64.length > 0) {
        const match = body.imageBase64.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
        if (match) {
          imageMimeType = match[1];
          imageBase64 = match[2];
        } else if (/^[A-Za-z0-9+/=]+$/.test(body.imageBase64.slice(0, 128))) {
          imageMimeType = 'image/jpeg';
          imageBase64 = body.imageBase64;
        }
      }

      const result = await runGroundedQuery({
        query,
        language,
        stationName: station?.english_name,
        lat,
        lng,
        imageBase64,
        imageMimeType,
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Query failed' });
    }
  });

  app.post('/api/receipts', async (req, res) => {
    try {
      const body = req.body ?? {};
      const query = typeof body.query === 'string' ? body.query.trim().slice(0, 400) : '';
      if (!query) {
        res.status(400).json({ error: 'query is required for Receipts comparison' });
        return;
      }
      const language = sanitizeLang(body.language);
      const station = BOOTSTRAP.stations.find((s) => s.station_id === body.stationId);
      const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : station?.station_lat;
      const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? body.lng : station?.station_lng;

      const result = await runReceiptsComparison({
        query,
        language,
        stationName: station?.english_name,
        lat,
        lng,
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Receipts comparison failed' });
    }
  });

  app.post('/api/nearby', async (req, res) => {
    try {
      const body = req.body ?? {};
      const station =
        BOOTSTRAP.stations.find((s) => s.station_id === body.stationId) ??
        BOOTSTRAP.stations.find((s) => s.station_id === 'PMR-L3-23') ??
        BOOTSTRAP.stations[0];

      const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : station.station_lat;
      const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? body.lng : station.station_lng;
      const radiusMeters = Math.min(2000, Math.max(200, Number(body.radiusMeters) || 500));
      const category = typeof body.category === 'string' ? body.category.slice(0, 40) : 'Food';
      const language = sanitizeLang(body.language);
      const customQuery =
        typeof body.customQuery === 'string' ? body.customQuery.trim().slice(0, 200) : undefined;

      const nearby = await searchNearbyPlaces({
        stationName: station.english_name,
        lat,
        lng,
        radiusMeters,
        category,
        language,
        customQuery,
      });

      // Pick a sourced heritage fact associated with a segment touching this station
      const matchingSegment = BOOTSTRAP.segments.find(
        (seg) =>
          seg.to_station_id === station.station_id || seg.from_station_id === station.station_id
      );
      const heritageFact = matchingSegment
        ? (BOOTSTRAP.packs[matchingSegment.segment_id]?.[0] ?? null)
        : (BOOTSTRAP.packs['SEG-L3-18']?.[0] ?? null);

      res.json({
        summary: nearby.summary,
        places: nearby.places,
        heritageFact,
        sources: nearby.sources,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Nearby search failed' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const PORT = Number(process.env.PORT) || 3000;

createApp()
  .then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`PETH server listening on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start PETH server:', err);
    process.exit(1);
  });
