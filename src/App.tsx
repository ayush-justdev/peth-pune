import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  Landmark,
  Navigation,
  Sliders,
} from 'lucide-react';
import { DemoLabDrawer } from './components/DemoLabDrawer';
import { ExitModeView } from './components/ExitModeView';
import { InTrainModeView } from './components/InTrainModeView';
import { LandmarksAboutModal } from './components/LandmarksAboutModal';
import { OpeningIntro } from './components/OpeningIntro';
import { PethBrandMark, PmcLogo, PuneMetroLogo } from './components/PuneriMotifs';
import { ReceiptsModal } from './components/ReceiptsModal';
import { StationModeView } from './components/StationModeView';
import type {
  BootstrapPayload,
  Direction,
  FallbackTier,
  GeoStatus,
  LanguageCode,
  LiveLocationState,
  ModeDepth,
  NarrationResponse,
  NearbyResponse,
  QueryResponse,
  TransitMode,
} from './types/peth';
import {
  formatDistanceLabel,
  getLineDisplayName,
  getStationDisplayName,
  UI_COPY,
} from './utils/i18n';
import {
  calculateOfflineReadingSec,
  calculateWordBudget,
  CLOSING_RESERVE_SEC,
  detectActivePassThrough,
  detectTravelDirection,
  estimateSentenceDurationSec,
  findNearestStation,
  getObservedOrNominalDuration,
  haversineMeters,
  OUTBOUND_LOG_STORAGE_KEY,
  type OutboundHopLog,
  recordStationArrival,
  resolveActiveSegment,
  resolveTransitMode,
  shouldSpeakNextSentence,
} from './utils/transit';

const PASSPORT_STORAGE_KEY = 'peth_heritage_passport_v1';

function loadOutboundLog(): OutboundHopLog {
  try {
    const raw = window.localStorage.getItem(OUTBOUND_LOG_STORAGE_KEY);
    if (!raw) return { arrivals: {}, hopDurationsSec: {} };
    const parsed = JSON.parse(raw) as OutboundHopLog;
    return {
      arrivals: parsed.arrivals ?? {},
      hopDurationsSec: parsed.hopDurationsSec ?? {},
    };
  } catch {
    return { arrivals: {}, hopDurationsSec: {} };
  }
}

function loadDiscoveredLandmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
    if (!raw) return ['sppu-main-building'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : ['sppu-main-building'];
  } catch {
    return ['sppu-main-building'];
  }
}

/**
 * Find an installed browser SpeechSynthesis voice strictly matching EN or HI.
 * NEVER returns a voice for Marathi ('mr') so Marathi Devanagari is NEVER read by an English voice.
 */
function findMatchingBrowserVoice(lang: LanguageCode): SpeechSynthesisVoice | null {
  if (lang === 'mr') return null;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  const targetPrefix = lang === 'hi' ? 'hi' : 'en';
  return (
    voices.find((v) => v.lang.toLowerCase() === `${targetPrefix}-in`) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ??
    null
  );
}

export default function App() {
  // ?autostart=1 bypasses intro cleanly in automated tests
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });

  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  // Core navigation & user preferences
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [selectedLineId, setSelectedLineId] = useState<string>('PMR-L3');
  const [direction, setDirection] = useState<Direction>('outbound');
  const [modeDepth, setModeDepth] = useState<ModeDepth>('tourist');
  const [audioFirstMode, setAudioFirstMode] = useState<boolean>(false);

  // Pune Heritage Passport (Tourist Mode collector)
  const [discoveredLandmarkIds, setDiscoveredLandmarkIds] = useState<string[]>(() =>
    typeof window !== 'undefined' ? loadDiscoveredLandmarks() : ['sppu-main-building']
  );

  // Transit State Machine (starts seamlessly in live corridor view; auto-GPS switches Station/In-Train/Exit)
  const [mode, setMode] = useState<TransitMode>('in_train');
  const [modeOverride, setModeOverride] = useState<TransitMode | null>(null);
  const [currentStationId, setCurrentStationId] = useState<string>('PMR-L3-14');
  const [destinationStationId, setDestinationStationId] = useState<string>('PMR-L3-23');
  const [activePassThroughId, setActivePassThroughId] = useState<string | null>(null);
  const lastGeoFixRef = useRef<{ lat: number; lng: number; timeMs: number } | null>(null);
  const hadActiveRideRef = useRef<boolean>(false);
  const manualStationJumpRef = useRef<boolean>(false);

  // Live Frontend GPS State
  const [geoStatus, setGeoStatus] = useState<GeoStatus>('idle');
  const [liveLocation, setLiveLocation] = useState<LiveLocationState | null>(null);

  // Telemetry & Demo Lab Simulation
  const [simulatedSpeedKmh, setSimulatedSpeedKmh] = useState<number>(38);
  const [etaSeconds, setEtaSeconds] = useState<number>(45);
  const [nextTrainSec, setNextTrainSec] = useState<number>(142);
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);
  const [simulateTunnel, setSimulateTunnel] = useState<boolean>(false);
  const [outboundLog, setOutboundLog] = useState<OutboundHopLog>(() =>
    typeof window !== 'undefined' ? loadOutboundLog() : { arrivals: {}, hopDurationsSec: {} }
  );

  // Narration & Audio Pacing Engine
  const [narration, setNarration] = useState<NarrationResponse | null>(null);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [captionLarge, setCaptionLarge] = useState<boolean>(false);
  const [fallbackTier, setFallbackTier] = useState<FallbackTier>('live_gemini');
  const [audioProvider, setAudioProvider] = useState<string>('Gemini Voice');
  const [offlineCountdownSec, setOfflineCountdownSec] = useState<number>(6);

  // Session audio cache + TTS quota circuit breaker (avoids repeated 429 requests)
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const closingSpokenRef = useRef<string | null>(null);
  const ttsQuotaFallbackRef = useRef<boolean>(false);
  const activePlayTokenRef = useRef<number>(0);

  // Window Q&A + Receipts
  const [queryResult, setQueryResult] = useState<QueryResponse | null>(null);
  const [queryLoading, setQueryLoading] = useState<boolean>(false);
  const [receiptsOpen, setReceiptsOpen] = useState<boolean>(false);
  const [receiptsSeedQuery, setReceiptsSeedQuery] = useState<string>('');

  // Exit Mode Nearby Discovery (defaults align with Tourist Mode: Heritage + 500m)
  const [exitRadius, setExitRadius] = useState<number>(500);
  const [exitCategory, setExitCategory] = useState<string>('Heritage');
  const [nearbyData, setNearbyData] = useState<NearbyResponse | null>(null);
  const [nearbyLoading, setNearbyLoading] = useState<boolean>(false);

  // Modals & Drawers
  const [demoLabOpen, setDemoLabOpen] = useState<boolean>(false);
  const [landmarksOpen, setLandmarksOpen] = useState<boolean>(false);
  const [initialLandmarkId, setInitialLandmarkId] = useState<string | null>(null);

  const copy = UI_COPY[language];

  const markLandmarkDiscovered = useCallback((landmarkId: string) => {
    setDiscoveredLandmarkIds((prev) => {
      if (prev.includes(landmarkId)) return prev;
      const next = [...prev, landmarkId];
      try {
        window.localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Switch Tourist vs Commuter depth & sync Exit Mode defaults immediately
  const handleChangeModeDepth = useCallback((nextDepth: ModeDepth) => {
    setModeDepth(nextDepth);
    if (nextDepth === 'tourist') {
      setExitCategory('Heritage');
      setExitRadius(500);
    } else {
      setExitCategory('Bus/Auto');
      setExitRadius(200);
    }
  }, []);

  // Stop any playing audio immediately (critical when switching EN/HI/MR mid-ride)
  const stopAllAudio = useCallback(() => {
    activePlayTokenRef.current += 1;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const handleChangeLanguage = useCallback(
    (nextLang: LanguageCode) => {
      stopAllAudio();
      closingSpokenRef.current = null;
      setLanguage(nextLang);
    },
    [stopAllAudio]
  );

  // Sync <html data-lang="mr|hi|en" lang="..."> so exact typography rules bind globally
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.lang = language;
      document.documentElement.lang = language;
    }
  }, [language]);

  // Fetch /api/bootstrap on mount
  useEffect(() => {
    let active = true;
    fetch('/api/bootstrap')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load PETH corridor data');
        return res.json();
      })
      .then((payload: BootstrapPayload) => {
        if (!active) return;
        setBootstrap(payload);
      })
      .catch((err) => {
        if (!active) return;
        setBootError((err as Error).message || 'Could not reach server');
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-stamp iconic corridor landmarks as rider visits their stations
  useEffect(() => {
    if (currentStationId === 'PMR-L3-19') markLandmarkDiscovered('sppu-main-building');
    if (currentStationId === 'PMR-L3-23' || currentStationId === 'PMR-L1-11') {
      markLandmarkDiscovered('shaniwar-wada');
    }
    if (currentStationId === 'PMR-L1-12') markLandmarkDiscovered('dagdusheth-ganpati');
    if (currentStationId === 'PMR-L2-16') markLandmarkDiscovered('aga-khan-palace');
    if (currentStationId === 'PMR-L4-02' || currentStationId === 'PMR-L2-01') {
      markLandmarkDiscovered('sinhagad-fort');
    }
  }, [currentStationId, markLandmarkDiscovered]);

  // Derived active line, stations, and segment
  const activeLine = useMemo(() => {
    if (!bootstrap) return null;
    return bootstrap.lines.find((l) => l.line_id === selectedLineId) ?? bootstrap.lines[0];
  }, [bootstrap, selectedLineId]);

  const allLineStations = useMemo(() => {
    if (!bootstrap || !activeLine) return [];
    return bootstrap.stations.filter((s) => s.line_id === activeLine.line_id);
  }, [bootstrap, activeLine]);

  const operationalStations = useMemo(
    () => allLineStations.filter((s) => s.is_operational),
    [allLineStations]
  );

  const passThroughStations = useMemo(
    () => allLineStations.filter((s) => s.is_pass_through),
    [allLineStations]
  );

  const currentStation = useMemo(() => {
    return (
      operationalStations.find((s) => s.station_id === currentStationId) ??
      operationalStations[0] ??
      null
    );
  }, [operationalStations, currentStationId]);

  const activeSegmentBundle = useMemo(() => {
    if (!bootstrap || !activeLine || !currentStation) {
      return { segment: null, fromStation: null, toStation: null, nextIndex: 0 };
    }
    return resolveActiveSegment({
      lineId: activeLine.line_id,
      currentStationId: currentStation.station_id,
      direction,
      operationalStations,
      segments: bootstrap.segments,
    });
  }, [bootstrap, activeLine, currentStation, direction, operationalStations]);

  const segmentTiming = useMemo(() => {
    const nominal = activeSegmentBundle.segment?.nominal_duration_sec ?? 120;
    if (!activeSegmentBundle.fromStation || !activeSegmentBundle.toStation) {
      return { durationSec: nominal, source: 'nominal_timetable' as const };
    }
    return getObservedOrNominalDuration(
      outboundLog,
      activeSegmentBundle.fromStation.station_id,
      activeSegmentBundle.toStation.station_id,
      nominal
    );
  }, [activeSegmentBundle, outboundLog]);

  const isTunnelMode =
    simulateTunnel ||
    activeSegmentBundle.segment?.elevated_or_underground === 'underground' ||
    currentStation?.elevated_or_underground === 'underground';

  const activePassThroughStation = useMemo(() => {
    if (!activePassThroughId) return null;
    return passThroughStations.find((s) => s.station_id === activePassThroughId) ?? null;
  }, [activePassThroughId, passThroughStations]);

  const handleSelectLine = useCallback(
    (lineId: string) => {
      manualStationJumpRef.current = true;
      stopAllAudio();
      setSelectedLineId(lineId);
      setActivePassThroughId(null);
      if (!bootstrap) return;
      const ops = bootstrap.stations.filter((s) => s.line_id === lineId && s.is_operational);
      if (ops.length > 0) {
        const startIdx = lineId === 'PMR-L3' ? Math.min(13, ops.length - 2) : 0;
        setCurrentStationId(ops[startIdx].station_id);
        setDestinationStationId(ops[ops.length - 1].station_id);
      }
    },
    [bootstrap, stopAllAudio]
  );

  // Log outbound station arrival timestamps in localStorage for return-leg timetable fallback
  const logStationArrival = useCallback(
    (fromId: string | null, arrivedId: string) => {
      if (direction !== 'outbound') return;
      setOutboundLog((prev) => {
        const next = recordStationArrival(prev, fromId, arrivedId, Date.now());
        try {
          window.localStorage.setItem(OUTBOUND_LOG_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
        return next;
      });
    },
    [direction]
  );

  // Automatic continuous GPS + Google Maps / stations.json tracking
  const geoCtxRef = useRef({
    direction,
    mode,
    modeOverride,
    currentStationId,
    destinationStationId,
    allLineStations,
    operationalStations,
    passThroughStations,
    toStation: activeSegmentBundle.toStation,
    allOperationalStations: bootstrap?.stations.filter((s) => s.is_operational) ?? [],
    logStationArrival,
  });
  geoCtxRef.current = {
    direction,
    mode,
    modeOverride,
    currentStationId,
    destinationStationId,
    allLineStations,
    operationalStations,
    passThroughStations,
    toStation: activeSegmentBundle.toStation,
    allOperationalStations: bootstrap?.stations.filter((s) => s.is_operational) ?? [],
    logStationArrival,
  };

  const handleGeoSuccess = useCallback((pos: GeolocationPosition) => {
    const ctx = geoCtxRef.current;
    if (ctx.operationalStations.length === 0) return;

    const { latitude, longitude, accuracy, speed } = pos.coords;
    const nowMs = Date.now();
    const prevFix = lastGeoFixRef.current;

    let computedSpeedMps = typeof speed === 'number' && speed >= 0 ? speed : 0;
    if ((speed === null || speed < 0) && prevFix) {
      const dtSec = Math.max(1, (nowMs - prevFix.timeMs) / 1000);
      const distM = haversineMeters(prevFix.lat, prevFix.lng, latitude, longitude);
      computedSpeedMps = distM / dtSec;
    }

    const nearestOnLine = findNearestStation(latitude, longitude, ctx.operationalStations);
    const nearestAny = findNearestStation(latitude, longitude, ctx.allOperationalStations);
    const nearest = nearestOnLine ?? nearestAny;

    setGeoStatus('active');
    setLiveLocation({
      lat: latitude,
      lng: longitude,
      accuracyM: typeof accuracy === 'number' && Number.isFinite(accuracy) ? Math.round(accuracy) : null,
      speedMps: Number.isFinite(computedSpeedMps) ? computedSpeedMps : null,
      updatedAtMs: nowMs,
      nearestStationId: nearest?.station.station_id ?? null,
      nearestDistanceM: nearest?.distanceM ?? null,
    });

    if (prevFix && !ctx.modeOverride) {
      const detectedDir = detectTravelDirection(
        prevFix.lat,
        prevFix.lng,
        latitude,
        longitude,
        ctx.allLineStations,
        ctx.direction
      );
      if (detectedDir !== ctx.direction) {
        setDirection(detectedDir);
      }
    }
    lastGeoFixRef.current = { lat: latitude, lng: longitude, timeMs: nowMs };

    // Snap to nearest operational station when within 120m (or within 15km if user hasn't manually overridden station)
    if (nearest) {
      const withinCorridorSnap = !manualStationJumpRef.current && nearest.distanceM <= 15000;
      if (nearest.distanceM <= 120 || withinCorridorSnap) {
        if (nearest.station.line_id !== selectedLineId && withinCorridorSnap) {
          setSelectedLineId(nearest.station.line_id);
        }
        if (nearest.station.station_id !== ctx.currentStationId) {
          ctx.logStationArrival(ctx.currentStationId, nearest.station.station_id);
          setCurrentStationId(nearest.station.station_id);
        }
      }
    }

    if (ctx.modeOverride) return;

    const dest = ctx.operationalStations.find((s) => s.station_id === ctx.destinationStationId);
    const distToDest = dest
      ? haversineMeters(latitude, longitude, dest.station_lat, dest.station_lng)
      : 9999;

    const passing = detectActivePassThrough(latitude, longitude, ctx.passThroughStations);
    if (passing) {
      setActivePassThroughId(passing.station_id);
    }

    if (computedSpeedMps >= 5) {
      hadActiveRideRef.current = true;
      const nextSt = ctx.toStation;
      if (nextSt) {
        const remM = haversineMeters(latitude, longitude, nextSt.station_lat, nextSt.station_lng);
        const liveEta = Math.max(5, Math.min(300, Math.round(remM / Math.max(5, computedSpeedMps))));
        setEtaSeconds(liveEta);
      }
    }

    // Only auto-switch station/in_train/exit mode when rider is within 15km of the Pune Metro corridor
    if (nearest && nearest.distanceM <= 15000) {
      const resolved = resolveTransitMode({
        currentMode: ctx.mode,
        manualOverride: ctx.modeOverride,
        speedMetersPerSec: computedSpeedMps,
        distanceToNearestStationM: nearest.distanceM,
        distanceToDestinationM: distToDest,
        hasReachedDestination:
          hadActiveRideRef.current &&
          (ctx.currentStationId === ctx.destinationStationId || distToDest <= 150),
      });
      setMode(resolved);
    }
  }, [selectedLineId]);

  const handleGeoError = useCallback((err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      setGeoStatus('denied');
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setGeoStatus('unavailable');
    } else {
      setGeoStatus('error');
    }
  }, []);

  const requestLiveLocation = useCallback(
    (snapToNearest = false) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGeoStatus('unavailable');
        return;
      }
      if (snapToNearest) {
        manualStationJumpRef.current = false;
      }
      setGeoStatus((prev) => (prev === 'active' ? 'active' : 'locating'));
      navigator.geolocation.getCurrentPosition(handleGeoSuccess, handleGeoError, {
        enableHighAccuracy: true,
        maximumAge: snapToNearest ? 0 : 5000,
        timeout: 10000,
      });
    },
    [handleGeoSuccess, handleGeoError]
  );

  useEffect(() => {
    if (!bootstrap || operationalStations.length === 0) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('unavailable');
      return;
    }

    setGeoStatus((prev) => (prev === 'active' ? 'active' : 'locating'));
    navigator.geolocation.getCurrentPosition(handleGeoSuccess, handleGeoError, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
    });

    const watchId = navigator.geolocation.watchPosition(handleGeoSuccess, handleGeoError, {
      enableHighAccuracy: true,
      maximumAge: 3000,
      timeout: 10000,
    });

    return () => navigator.geolocation.clearWatch(watchId);
  }, [bootstrap, operationalStations.length, handleGeoSuccess, handleGeoError]);

  // Station mode next-train ticker
  useEffect(() => {
    if (mode !== 'station') return;
    const id = window.setInterval(() => {
      setNextTrainSec((s) => (s > 1 ? s - 1 : 210));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  // Fetch or reuse cached TTS clip for a single sentence (respects quota circuit breaker)
  const fetchTtsClip = useCallback(
    async (text: string, lang: LanguageCode): Promise<string | null> => {
      if (simulateOffline || ttsQuotaFallbackRef.current) return null;
      const cacheKey = `${lang}::${text}`;
      const existing = audioCacheRef.current.get(cacheKey);
      if (existing) return existing;

      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: lang }),
          signal: controller.signal,
        });
        window.clearTimeout(timer);
        if (!res.ok) return null;
        const json = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          provider?: string;
          fallback?: string;
          quotaExceeded?: boolean;
        };
        if (json.quotaExceeded) {
          ttsQuotaFallbackRef.current = true;
          return null;
        }
        if (json.audioBase64) {
          const dataUrl = `data:${json.mimeType || 'audio/wav'};base64,${json.audioBase64}`;
          audioCacheRef.current.set(cacheKey, dataUrl);
          setAudioProvider(UI_COPY[lang].tier1Live);
          return dataUrl;
        }
        return null;
      } catch {
        window.clearTimeout(timer);
        return null;
      }
    },
    [simulateOffline]
  );

  // Play an audio clip (with strict language synchronization & EN/HI-only SpeechSynthesis guard)
  const playSpokenLine = useCallback(
    async (text: string, lang: LanguageCode, onEnded?: () => void) => {
      stopAllAudio();
      const myToken = activePlayTokenRef.current;

      if (isMuted || !isPlaying || simulateOffline) return;

      const clipUrl = await fetchTtsClip(text, lang);
      // Guard against stale async resolution if user switched language mid-fetch
      if (activePlayTokenRef.current !== myToken) return;

      if (clipUrl) {
        setFallbackTier('live_gemini');
        const audio = new Audio(clipUrl);
        audioElRef.current = audio;
        audio.onended = () => {
          if (activePlayTokenRef.current === myToken) onEnded?.();
        };
        audio.play().catch(() => {
          // Browser autoplay may pause before gesture; captions remain visible
        });
        return;
      }

      // Fallback Tier 2: Offline/Text-Only captions (+ SpeechSynthesis ONLY if device has matching EN/HI voice; NEVER Marathi)
      setFallbackTier('cached_pack');
      setAudioProvider(UI_COPY[lang].offlineTextOnly);
      const readSec = calculateOfflineReadingSec(text);
      setOfflineCountdownSec(readSec);

      const matchedVoice = findMatchingBrowserVoice(lang);
      if (matchedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const utter = new SpeechSynthesisUtterance(text);
          utter.voice = matchedVoice;
          utter.lang = matchedVoice.lang || (lang === 'hi' ? 'hi-IN' : 'en-IN');
          utter.onend = () => {
            if (activePlayTokenRef.current === myToken) onEnded?.();
          };
          window.speechSynthesis.speak(utter);
        } catch {
          // Reading timer advances captions cleanly
        }
      }
    },
    [isMuted, isPlaying, simulateOffline, fetchTtsClip, stopAllAudio]
  );

  // Stop audio if leaving In-Train mode or muting/pausing
  useEffect(() => {
    if (mode !== 'in_train' || isMuted || !isPlaying) {
      stopAllAudio();
    }
  }, [mode, isMuted, isPlaying, stopAllAudio]);

  // Fetch segment narration whenever segment, language, depth, or offline toggle changes
  useEffect(() => {
    if (mode !== 'in_train' || !bootstrap || !currentStation) return;

    stopAllAudio();
    const segId = activeSegmentBundle.segment?.segment_id ?? `LIVE-${currentStation.station_id}`;
    const localPack = bootstrap.packs[segId] ?? [];
    const wordBudget = calculateWordBudget({
      etaSeconds: Math.max(20, etaSeconds),
      language,
    });

    closingSpokenRef.current = null;
    const passIds = activeSegmentBundle.segment?.pass_through_station_ids ?? [];
    setActivePassThroughId(passIds.length > 0 ? passIds[0] : null);

    const buildLocalFallback = (): NarrationResponse => {
      const nextSt = activeSegmentBundle.toStation ?? currentStation;
      const nextName = getStationDisplayName(nextSt, language);
      const limit = modeDepth === 'commuter' ? 1 : 4;
      const sentences = localPack.slice(0, limit).map((f) => {
        let text = f.text[language] || f.text.en;
        if (modeDepth === 'commuter') {
          const firstSentence = text.split(/(?<=[.।!?])\s+/)[0] || text;
          const words = firstSentence.split(/\s+/).filter(Boolean);
          text = words.length > 20 ? `${words.slice(0, 18).join(' ')}…` : firstSentence;
        }
        return {
          text,
          fact_id: f.fact_id,
          source_title: f.source_title,
          source_url: f.source_url,
          then_text: f.then_text[language] || f.then_text.en,
          now_text: f.now_text[language] || f.now_text.en,
          verified: f.verified,
        };
      });
      return {
        sentences:
          sentences.length > 0
            ? sentences
            : [
                {
                  text:
                    language === 'mr'
                      ? `${nextName} कडे प्रवास सुरू आहे. जवळचे प्रमुख ठिकाण: ${nextSt.landmark_name}.`
                      : language === 'hi'
                        ? `${nextName} की ओर यात्रा जारी है। पास का प्रमुख स्थान: ${nextSt.landmark_name}।`
                        : `Travelling toward ${nextName}. Nearby landmark: ${nextSt.landmark_name}.`,
                  fact_id: 'LOCAL-FALLBACK',
                  source_title: 'Pune Metro Station Guide',
                  source_url: nextSt.station_url,
                  then_text: nextSt.notes || 'Historic Pune corridor.',
                  now_text: nextSt.landmark_name,
                  verified: nextSt.tier < 3,
                },
              ],
        closing_line:
          language === 'mr'
            ? `पुढील स्थानक ${nextName} येत आहे. जवळचे ठिकाण: ${nextSt.landmark_name}.`
            : language === 'hi'
              ? `अगला स्टेशन ${nextName} आ रहा है। पास का प्रमुख स्थान: ${nextSt.landmark_name}।`
              : `Approaching ${nextName}. Nearest landmark: ${nextSt.landmark_name}.`,
        wordBudget,
        source: 'cached_pack',
      };
    };

    if (simulateOffline) {
      setNarration(buildLocalFallback());
      setActiveSentenceIdx(0);
      setFallbackTier('cached_pack');
      setAudioProvider(UI_COPY[language].offlineTextOnly);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    fetch('/api/narrate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        segmentId: segId,
        direction,
        language,
        etaSeconds: Math.max(20, etaSeconds),
        wordBudget,
        modeDepth,
        nextStationId: activeSegmentBundle.toStation?.station_id,
        factPack: localPack,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Narration error');
        return res.json();
      })
      .then((data: NarrationResponse) => {
        window.clearTimeout(timeout);
        if (cancelled) return;
        setNarration(data);
        setActiveSentenceIdx(0);
        const liveOk = data.source === 'gemini_live' && !ttsQuotaFallbackRef.current;
        setFallbackTier(liveOk ? 'live_gemini' : 'cached_pack');
        setAudioProvider(
          liveOk ? UI_COPY[language].tier1Live : UI_COPY[language].offlineTextOnly
        );
      })
      .catch(() => {
        window.clearTimeout(timeout);
        if (cancelled) return;
        setNarration(buildLocalFallback());
        setActiveSentenceIdx(0);
        setFallbackTier('cached_pack');
        setAudioProvider(UI_COPY[language].offlineTextOnly);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mode,
    currentStationId,
    direction,
    language,
    modeDepth,
    simulateOffline,
    activeSegmentBundle.segment?.segment_id,
  ]);

  // Speak active sentence on-demand (respecting closing_reserve guard) OR trigger closing_line on arrival
  useEffect(() => {
    if (mode !== 'in_train' || !narration || !isPlaying) return;

    if (etaSeconds <= CLOSING_RESERVE_SEC) {
      if (narration.closing_line && closingSpokenRef.current !== narration.closing_line) {
        closingSpokenRef.current = narration.closing_line;
        void playSpokenLine(narration.closing_line, language);
      }
      return;
    }

    const active = narration.sentences[activeSentenceIdx];
    if (!active) return;

    const estDur = estimateSentenceDurationSec(active.text, language);
    if (!shouldSpeakNextSentence(etaSeconds, estDur, CLOSING_RESERVE_SEC)) {
      return;
    }

    if (simulateOffline || fallbackTier === 'cached_pack' || ttsQuotaFallbackRef.current) {
      const readSec = calculateOfflineReadingSec(active.text);
      setOfflineCountdownSec(readSec);
    } else {
      void playSpokenLine(active.text, language, () => {
        setActiveSentenceIdx((idx) =>
          idx + 1 < narration.sentences.length ? idx + 1 : idx
        );
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, narration, activeSentenceIdx, isPlaying, isMuted, language, etaSeconds <= CLOSING_RESERVE_SEC]);

  // Live In-Train ETA countdown & offline caption reading timer
  useEffect(() => {
    if (mode !== 'in_train' || !isPlaying) return;
    const id = window.setInterval(() => {
      setEtaSeconds((prev) => {
        if (prev <= 1) {
          if (
            activeSegmentBundle.toStation &&
            activeSegmentBundle.toStation.station_id !== currentStationId
          ) {
            logStationArrival(currentStationId, activeSegmentBundle.toStation.station_id);
            const arrivedId = activeSegmentBundle.toStation.station_id;
            setCurrentStationId(arrivedId);
            if (arrivedId === destinationStationId && !modeOverride) {
              setMode('exit');
            }
          }
          return 45;
        }
        return prev - 1;
      });

      if (fallbackTier === 'cached_pack' && narration && narration.sentences.length > 1) {
        setOfflineCountdownSec((c) => {
          if (c <= 1) {
            setActiveSentenceIdx((idx) =>
              idx + 1 < narration.sentences.length ? idx + 1 : 0
            );
            return 6;
          }
          return c - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    mode,
    isPlaying,
    activeSegmentBundle.toStation,
    currentStationId,
    destinationStationId,
    modeOverride,
    fallbackTier,
    narration,
    logStationArrival,
  ]);

  // Prefer live frontend GPS coordinates when active & not manually overridden to another station
  const activeQueryCoords = useMemo(() => {
    if (!currentStation) return { lat: 18.5284, lng: 73.8548 };
    if (liveLocation && !manualStationJumpRef.current) {
      return { lat: liveLocation.lat, lng: liveLocation.lng };
    }
    return { lat: currentStation.station_lat, lng: currentStation.station_lng };
  }, [currentStation, liveLocation]);

  // Fetch Exit Mode nearby places whenever Exit mode, station, radius, category, or language changes
  const fetchNearby = useCallback(
    async (opts?: { customQuery?: string }) => {
      if (!currentStation) return;
      setNearbyLoading(true);
      try {
        const res = await fetch('/api/nearby', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stationId: currentStation.station_id,
            lat: activeQueryCoords.lat,
            lng: activeQueryCoords.lng,
            radiusMeters: exitRadius,
            category: exitCategory,
            language,
            customQuery: opts?.customQuery,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as NearbyResponse;
          setNearbyData(json);
        }
      } catch {
        // Keep previous data cleanly
      } finally {
        setNearbyLoading(false);
      }
    },
    [currentStation, activeQueryCoords.lat, activeQueryCoords.lng, exitRadius, exitCategory, language]
  );

  useEffect(() => {
    if (mode === 'exit' && currentStation) {
      void fetchNearby();
    }
  }, [mode, currentStation, exitRadius, exitCategory, language, fetchNearby]);

  // Custom grounded query handler (In-Train Q&A + single-frame window snap)
  const handleSubmitQuery = useCallback(
    async (query: string, imageBase64?: string) => {
      if (!currentStation) return;
      setQueryLoading(true);
      try {
        const res = await fetch('/api/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query,
            language,
            stationId: currentStation.station_id,
            lat: activeQueryCoords.lat,
            lng: activeQueryCoords.lng,
            imageBase64,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as QueryResponse;
          setQueryResult(json);
        }
      } catch {
        setQueryResult({
          answer: UI_COPY[language].networkDropped,
          sources: [],
          latencyMs: 0,
          grounded: false,
        });
      } finally {
        setQueryLoading(false);
      }
    },
    [currentStation, activeQueryCoords.lat, activeQueryCoords.lng, language]
  );

  const handleSetSimulatedSpeed = (kmh: number) => {
    setSimulatedSpeedKmh(kmh);
    if (!modeOverride) {
      if (kmh >= 30) {
        setMode('in_train');
        setEtaSeconds(45);
      } else if (kmh < 5) {
        setMode('station');
      }
    }
  };

  if (bootError) {
    return (
      <div
        data-lang={language}
        className="min-h-screen flex items-center justify-center p-6 bg-[#FFFDF9]"
      >
        <div className="card-3d max-w-md w-full rounded-3xl p-6 text-center space-y-3">
          <PethBrandMark className="w-11 h-11 mx-auto" />
          <h1 className="font-display text-xl font-bold text-[#1A1412]">
            {copy.serverErrorTitle}
          </h1>
          <p className="text-sm text-[#574C46]">{bootError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-3d-bhagwa min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            {copy.retryConnection}
          </button>
        </div>
      </div>
    );
  }

  if (!bootstrap || !activeLine || !currentStation) {
    return (
      <div
        data-lang={language}
        className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FFFDF9] p-4"
      >
        <PethBrandMark className="w-11 h-11" />
        <p className="text-sm font-medium text-[#574C46] text-center">{copy.loadingApp}</p>
      </div>
    );
  }

  const distanceRemainingM = Math.round(
    (activeSegmentBundle.segment?.distance_m ?? 900) *
      (etaSeconds / Math.max(1, segmentTiming.durationSec))
  );

  return (
    <div
      data-mode={mode}
      data-lang={language}
      className={`min-h-screen w-full overflow-x-hidden flex flex-col bg-[#FFFDF9] text-[#1A1412] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-10 ${
        audioFirstMode ? 'a11y-high-contrast text-[17px]' : ''
      }`}
    >
      {/* Full 3D CSS+SVG Metro Startup Intro (0–6.6s, skippable anytime) */}
      {showIntro && (
        <OpeningIntro
          onComplete={() => setShowIntro(false)}
          language={language}
          copy={copy}
          isMuted={isMuted}
        />
      )}

      {/* Paithani Geometric Accent Line */}
      <div className="h-1 w-full paithani-top-border" />

      {/* 1. Compact Sticky Top Bar: PETH (.font-wordmark) + Pune Metro & PMC mini badges + EN|हिं|मर + Tourist|Commuter */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EFE0D1] shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-[54px] py-1.5 flex items-center justify-between gap-2">
          {/* Left: Wordmark + Pune Metro & PMC Mini Badges */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => {
                setModeOverride(null);
                setMode('in_train');
              }}
              className="flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PethBrandMark className="w-7 h-7 sm:w-8 sm:h-8" />
              <span className="font-wordmark text-lg sm:text-xl tracking-wide text-[#1A1412] leading-none">
                {copy.wordmark}
              </span>
            </button>

            <span className="h-4 w-px bg-[#E6D4C1] shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <PuneMetroLogo className="w-5 h-5 sm:w-6 sm:h-6" labelText={copy.puneMetroLabel} />
              <PmcLogo className="w-5 h-5 sm:w-6 sm:h-6" labelText={copy.pmcLabel} />
            </div>
          </div>

          {/* Right: Compact EN|हिं|मर Pill + Tourist|Commuter Pill */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language selection"
              className="inline-flex items-center p-0.5 rounded-xl bg-[#FFF4EB] border border-[#F1E6DA] shadow-inner shrink-0"
            >
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'hi', label: 'हिं' },
                  { code: 'mr', label: 'मर' },
                ] as Array<{ code: LanguageCode; label: string }>
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleChangeLanguage(item.code)}
                  className={`min-h-[34px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    language === item.code
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'text-[#574C46] hover:text-[#1A1412]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Rider mode"
              className="inline-flex items-center p-0.5 rounded-xl bg-[#FFF4EB] border border-[#F1E6DA] shadow-inner shrink-0"
            >
              <button
                type="button"
                onClick={() => handleChangeModeDepth('tourist')}
                className={`min-h-[34px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                  modeDepth === 'tourist'
                    ? 'bg-[#FF6B00] text-white shadow-xs'
                    : 'text-[#574C46]'
                }`}
              >
                {copy.tourist}
              </button>
              <button
                type="button"
                onClick={() => handleChangeModeDepth('commuter')}
                className={`min-h-[34px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                  modeDepth === 'commuter'
                    ? 'bg-[#1A1412] text-white shadow-xs'
                    : 'text-[#574C46]'
                }`}
              >
                {copy.commuter}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Slim Line Selector + Utility Strip (non-sticky so mobile sticky height stays strictly < 10%) */}
      <div className="border-b border-[#F1E6DA] bg-[#FFFDF9]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div
            role="group"
            aria-label="Pune Metro lines"
            className="flex items-center gap-1.5 shrink-0"
          >
            {bootstrap.lines.map((line) => {
              const selected = line.line_id === activeLine.line_id;
              return (
                <button
                  key={line.line_id}
                  type="button"
                  onClick={() => handleSelectLine(line.line_id)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    selected ? 'btn-3d-dark' : 'btn-3d-cream text-[#574C46]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: line.color }}
                    aria-hidden="true"
                  />
                  <span>{getLineDisplayName(line, language)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="live-gps-pill"
              onClick={() => requestLiveLocation(true)}
              title={
                liveLocation
                  ? `${liveLocation.lat.toFixed(5)}, ${liveLocation.lng.toFixed(5)}`
                  : copy.gpsEnable
              }
              className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                geoStatus === 'active'
                  ? 'btn-3d-cream text-emerald-800 border-emerald-300'
                  : 'btn-3d-cream text-[#9A3412]'
              }`}
            >
              <Navigation
                className={`w-3.5 h-3.5 shrink-0 ${
                  geoStatus === 'active'
                    ? 'text-emerald-600'
                    : geoStatus === 'locating'
                      ? 'text-[#FF6B00] animate-pulse'
                      : 'text-[#9A3412]'
                }`}
              />
              <span>
                {geoStatus === 'active' && liveLocation
                  ? liveLocation.nearestDistanceM !== null
                    ? `${copy.gpsLiveLabel} · ${formatDistanceLabel(liveLocation.nearestDistanceM, language)}`
                    : copy.gpsLiveLabel
                  : geoStatus === 'locating'
                    ? copy.gpsLocating
                    : geoStatus === 'denied'
                      ? copy.gpsDenied
                      : copy.gpsEnable}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !audioFirstMode;
                setAudioFirstMode(next);
                if (next) setCaptionLarge(true);
              }}
              aria-pressed={audioFirstMode}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                audioFirstMode ? 'btn-3d-dark' : 'btn-3d-cream text-[#574C46]'
              }`}
            >
              <Accessibility className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.audioFirst}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setInitialLandmarkId(null);
                setLandmarksOpen(true);
              }}
              className="btn-3d-cream min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Landmark className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.landmarksAbout}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Workspace (Consistent 16px mobile padding, zero horizontal overflow) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
        {mode === 'station' && (
          <StationModeView
            line={activeLine}
            stations={allLineStations}
            currentStation={currentStation}
            destinationStationId={destinationStationId}
            direction={direction}
            language={language}
            copy={copy}
            nextTrainSec={nextTrainSec}
            geoStatus={geoStatus}
            liveLocation={liveLocation}
            onRefreshLocation={() => requestLiveLocation(true)}
            onSelectStation={(id) => {
              manualStationJumpRef.current = true;
              setCurrentStationId(id);
            }}
            onSelectDestination={(id) => setDestinationStationId(id)}
            onToggleDirection={(dir) => setDirection(dir)}
            onExploreAround={() => {
              setModeOverride('exit');
              setMode('exit');
            }}
          />
        )}

        {mode === 'in_train' && (
          <InTrainModeView
            line={activeLine}
            allLineStations={allLineStations}
            currentStation={currentStation}
            nextStation={activeSegmentBundle.toStation}
            destinationStationId={destinationStationId}
            activePassThroughStation={activePassThroughStation}
            etaSeconds={etaSeconds}
            segmentDurationSec={segmentTiming.durationSec}
            distanceRemainingM={distanceRemainingM}
            durationSource={segmentTiming.source}
            isTunnelMode={isTunnelMode}
            modeDepth={modeDepth}
            landmarks={bootstrap.landmarks}
            discoveredLandmarkIds={discoveredLandmarkIds}
            language={language}
            copy={copy}
            sentences={narration?.sentences ?? []}
            activeSentenceIndex={activeSentenceIdx}
            closingLine={narration?.closing_line ?? ''}
            wordBudget={
              narration?.wordBudget ?? calculateWordBudget({ etaSeconds, language })
            }
            isPlaying={isPlaying}
            isMuted={isMuted}
            captionLarge={captionLarge}
            fallbackTier={fallbackTier}
            offlineCountdownSec={offlineCountdownSec}
            audioProvider={audioProvider}
            queryResult={queryResult}
            queryLoading={queryLoading}
            autoStartCamera={!showIntro}
            onTogglePlay={() => setIsPlaying((v) => !v)}
            onToggleMute={() => setIsMuted((v) => !v)}
            onNextSentence={() => {
              if (!narration || narration.sentences.length === 0) return;
              setActiveSentenceIdx((idx) => (idx + 1) % narration.sentences.length);
            }}
            onToggleCaptionSize={() => setCaptionLarge((v) => !v)}
            onSelectStation={(id) => {
              manualStationJumpRef.current = true;
              logStationArrival(currentStationId, id);
              setCurrentStationId(id);
              setEtaSeconds(45);
            }}
            onTriggerPassThrough={(id) =>
              setActivePassThroughId((prev) => (prev === id ? null : id))
            }
            onSubmitQuery={handleSubmitQuery}
            onOpenReceipts={(seedQuery) => {
              setReceiptsSeedQuery(seedQuery ?? '');
              setReceiptsOpen(true);
            }}
            onOpenLandmark={(id) => {
              markLandmarkDiscovered(id);
              setInitialLandmarkId(id);
              setLandmarksOpen(true);
            }}
          />
        )}

        {mode === 'exit' && (
          <ExitModeView
            line={activeLine}
            station={currentStation}
            modeDepth={modeDepth}
            language={language}
            copy={copy}
            radiusMeters={exitRadius}
            category={exitCategory}
            nearbyData={nearbyData}
            loading={nearbyLoading}
            geoStatus={geoStatus}
            liveLocation={liveLocation}
            onRefreshLocation={() => requestLiveLocation(true)}
            onChangeRadius={setExitRadius}
            onChangeCategory={setExitCategory}
            onCustomNearbyQuery={(q) => void fetchNearby({ customQuery: q })}
            onSpeakSummary={(summary) => void playSpokenLine(summary, language)}
          />
        )}

        {/* Tappable Pune Heritage Landmarks Quick-Strip */}
        <section
          aria-label={copy.landmarksStripTitle}
          className="pt-3 border-t border-[#F1E6DA]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-wordmark text-base text-[#1A1412]">
              {copy.landmarksStripTitle}
            </h2>
            <button
              type="button"
              onClick={() => {
                setInitialLandmarkId(null);
                setLandmarksOpen(true);
              }}
              className="text-xs font-bold text-[#9A3412] hover:underline cursor-pointer whitespace-nowrap"
            >
              {copy.viewAllLandmarks}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {bootstrap.landmarks.map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => {
                  markLandmarkDiscovered(lm.id);
                  setInitialLandmarkId(lm.id);
                  setLandmarksOpen(true);
                }}
                className="card-3d text-left p-3 rounded-2xl cursor-pointer"
              >
                <p className="text-[11px] font-bold text-[#9A3412]">{lm.era}</p>
                <p className="mt-0.5 font-wordmark text-sm text-[#1A1412] line-clamp-1">
                  {lm.name[language] || lm.name.en}
                </p>
                <p className="mt-0.5 text-[11px] text-[#574C46] line-clamp-1">
                  {lm.nearest_station}
                </p>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Clean Footer Attribution Bar with Pune Metro & PMC Emblems */}
      <footer className="border-t border-[#F1E6DA] bg-white/85">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#574C46]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <PuneMetroLogo className="w-6 h-6" showLabel labelText={copy.puneMetroLabel} />
              <span aria-hidden="true" className="text-[#D8C7B7]">
                ·
              </span>
              <PmcLogo className="w-6 h-6" showLabel labelText={copy.pmcLabel} />
            </div>
            <p className="leading-relaxed">{copy.attribution}</p>
          </div>
          <button
            type="button"
            onClick={() => setLandmarksOpen(true)}
            className="font-bold text-[#9A3412] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            {copy.aboutFooterBtn}
          </button>
        </div>
      </footer>

      {/* Single Floating 3D "Demo Lab" Pill for Indoor Hackathon Testing & Mode Overrides */}
      <button
        type="button"
        data-testid="floating-demo-lab-btn"
        onClick={() => setDemoLabOpen(true)}
        className="btn-3d-dark fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 min-h-[44px] px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
      >
        <Sliders className="w-4 h-4 text-[#FF8C24]" />
        <span>{copy.demoLab}</span>
      </button>

      {/* 3D Glass Receipts Comparison Modal (z-50 above navbar & floating pill) */}
      <ReceiptsModal
        open={receiptsOpen}
        initialQuery={receiptsSeedQuery}
        stationId={currentStation.station_id}
        lat={activeQueryCoords.lat}
        lng={activeQueryCoords.lng}
        language={language}
        copy={copy}
        onClose={() => setReceiptsOpen(false)}
      />

      {/* 3D Glass Judge Demo Lab Drawer (z-50) */}
      <DemoLabDrawer
        open={demoLabOpen}
        modeOverride={modeOverride}
        activeMode={mode}
        modeDepth={modeDepth}
        simulatedSpeedKmh={simulatedSpeedKmh}
        etaSeconds={etaSeconds}
        segmentDurationSec={segmentTiming.durationSec}
        simulateOffline={simulateOffline}
        simulateTunnel={simulateTunnel}
        operationalStations={operationalStations}
        passThroughStations={passThroughStations}
        currentStationId={currentStation.station_id}
        activePassThroughId={activePassThroughId}
        language={language}
        copy={copy}
        onClose={() => setDemoLabOpen(false)}
        onReplayIntro={() => setShowIntro(true)}
        onChangeLanguage={handleChangeLanguage}
        onChangeModeDepth={handleChangeModeDepth}
        onSetModeOverride={(m) => {
          setModeOverride(m);
          if (m) setMode(m);
        }}
        onSetSimulatedSpeed={handleSetSimulatedSpeed}
        onScrubEta={(sec) => setEtaSeconds(sec)}
        onJumpToStation={(id) => {
          manualStationJumpRef.current = true;
          logStationArrival(currentStationId, id);
          setCurrentStationId(id);
          setEtaSeconds(45);
        }}
        onTriggerPassThrough={(id) => setActivePassThroughId(id)}
        onToggleOffline={() => setSimulateOffline((v) => !v)}
        onToggleTunnel={() => setSimulateTunnel((v) => !v)}
      />

      {/* 3D Glass Pune Heritage Landmarks & About Modal (z-50) */}
      <LandmarksAboutModal
        open={landmarksOpen}
        landmarks={bootstrap.landmarks}
        language={language}
        copy={copy}
        initialLandmarkId={initialLandmarkId}
        onClose={() => setLandmarksOpen(false)}
        onReplayIntro={() => setShowIntro(true)}
        onMarkDiscovered={markLandmarkDiscovered}
      />
    </div>
  );
}
