import type {
  Direction,
  LanguageCode,
  SegmentRecord,
  StationRecord,
  TransitMode,
} from '../types/peth';

export const SPEECH_RATES_WPS: Record<LanguageCode, number> = {
  en: 2.4,
  hi: 2.1,
  mr: 2.0,
};

export const CLOSING_RESERVE_SEC = 6;
export const SAFETY_MARGIN = 0.85;
export const WALKING_SPEED_M_PER_MIN = 80;
export const OUTBOUND_LOG_STORAGE_KEY = 'peth_outbound_hop_times_v1';

/**
 * Haversine distance in meters between two WGS84 coordinates.
 */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Walking time in whole minutes at calibrated 80 m/min pace.
 */
export function estimateWalkMinutes(distanceMeters: number): number {
  if (distanceMeters <= 0) return 1;
  return Math.max(1, Math.ceil(distanceMeters / WALKING_SPEED_M_PER_MIN));
}

/**
 * Dynamic word budget formula calibrated per language, latency, and closing reserve:
 * budget = Math.max(12, Math.floor((etaSeconds - expectedLatencySec - closingReserveSec) * speechRate[lang] * safetyMargin))
 */
export function calculateWordBudget(params: {
  etaSeconds: number;
  language: LanguageCode;
  expectedLatencySec?: number;
  closingReserveSec?: number;
  safetyMargin?: number;
}): number {
  const {
    etaSeconds,
    language,
    expectedLatencySec = 2.5,
    closingReserveSec = CLOSING_RESERVE_SEC,
    safetyMargin = SAFETY_MARGIN,
  } = params;

  const speechRate = SPEECH_RATES_WPS[language] ?? SPEECH_RATES_WPS.en;
  const availableSpeechSec = etaSeconds - expectedLatencySec - closingReserveSec;
  return Math.max(12, Math.floor(availableSpeechSec * speechRate * safetyMargin));
}

/**
 * Estimate duration in seconds to speak a sentence in a given language.
 */
export function estimateSentenceDurationSec(text: string, language: LanguageCode): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const rate = SPEECH_RATES_WPS[language] ?? SPEECH_RATES_WPS.en;
  return Math.max(1.5, Number((words / rate).toFixed(1)));
}

/**
 * Guard ensuring we never start a sentence that would overrun closingReserveSec.
 */
export function shouldSpeakNextSentence(
  etaSeconds: number,
  sentenceDurationSec: number,
  closingReserveSec: number = CLOSING_RESERVE_SEC
): boolean {
  return etaSeconds - sentenceDurationSec > closingReserveSec;
}

/**
 * Offline caption reading timer = words / 3 seconds (minimum 3 seconds).
 */
export function calculateOfflineReadingSec(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.ceil(words / 3));
}

/**
 * Continuous 3-mode automatic GPS state machine resolver with Demo Lab manual override support.
 * - Speed >= 5 m/s -> In-Train
 * - Reached destination & walking away (> 120m at < 2.5 m/s) -> Exit
 * - Distance <= 120m to nearest station & speed < 2.5 m/s -> Station
 */
export function resolveTransitMode(params: {
  currentMode: TransitMode;
  manualOverride: TransitMode | null;
  speedMetersPerSec: number;
  distanceToNearestStationM: number;
  distanceToDestinationM: number;
  hasReachedDestination: boolean;
}): TransitMode {
  if (params.manualOverride) {
    return params.manualOverride;
  }

  // Auto trigger: In-Train when moving >= 5 m/s (~18 km/h) along corridor
  if (params.speedMetersPerSec >= 5) {
    return 'in_train';
  }

  // Auto trigger: Exit when train has reached destination and rider walks away (> 120m) at walking speed
  if (
    params.hasReachedDestination &&
    params.speedMetersPerSec < 2.5 &&
    params.distanceToDestinationM > 120
  ) {
    return 'exit';
  }

  // Auto trigger: Station when within 120m of a station and speed < 2.5 m/s
  if (params.distanceToNearestStationM <= 120 && params.speedMetersPerSec < 2.5) {
    return 'station';
  }

  return params.currentMode;
}

/**
 * Find nearest operational station to coordinates.
 */
export function findNearestStation(
  lat: number,
  lng: number,
  stations: StationRecord[]
): { station: StationRecord; distanceM: number } | null {
  if (stations.length === 0) return null;
  let best = stations[0];
  let bestDist = haversineMeters(lat, lng, best.station_lat, best.station_lng);
  for (let i = 1; i < stations.length; i++) {
    const s = stations[i];
    const d = haversineMeters(lat, lng, s.station_lat, s.station_lng);
    if (d < bestDist) {
      best = s;
      bestDist = d;
    }
  }
  return { station: best, distanceM: bestDist };
}

/**
 * Detect Outbound vs Inbound travel direction automatically from consecutive GPS fixes
 * along an ordered corridor of stations.
 */
export function detectTravelDirection(
  prevLat: number,
  prevLng: number,
  currLat: number,
  currLng: number,
  stations: StationRecord[],
  fallbackDirection: Direction
): Direction {
  if (stations.length < 2) return fallbackDirection;
  const moveDist = haversineMeters(prevLat, prevLng, currLat, currLng);
  if (moveDist < 20) return fallbackDirection;

  const first = stations[0];
  const last = stations[stations.length - 1];
  const prevToLast = haversineMeters(prevLat, prevLng, last.station_lat, last.station_lng);
  const currToLast = haversineMeters(currLat, currLng, last.station_lat, last.station_lng);
  const prevToFirst = haversineMeters(prevLat, prevLng, first.station_lat, first.station_lng);
  const currToFirst = haversineMeters(currLat, currLng, first.station_lat, first.station_lng);

  if (currToLast + 10 < prevToLast) return 'outbound';
  if (currToFirst + 10 < prevToFirst) return 'inbound';
  return fallbackDirection;
}

/**
 * Detect whether the train is currently passing near a closed pass-through station.
 */
export function detectActivePassThrough(
  lat: number,
  lng: number,
  passThroughStations: StationRecord[],
  thresholdMeters = 280
): StationRecord | null {
  const nearest = findNearestStation(lat, lng, passThroughStations);
  if (nearest && nearest.distanceM <= thresholdMeters) {
    return nearest.station;
  }
  return null;
}

/**
 * Resolve the active segment between current operational stop and next operational stop
 * respecting direction (outbound vs inbound).
 */
export function resolveActiveSegment(params: {
  lineId: string;
  currentStationId: string;
  direction: Direction;
  operationalStations: StationRecord[];
  segments: SegmentRecord[];
}): {
  segment: SegmentRecord | null;
  fromStation: StationRecord | null;
  toStation: StationRecord | null;
  nextIndex: number;
} {
  const { currentStationId, direction, operationalStations, segments } = params;
  const idx = operationalStations.findIndex((s) => s.station_id === currentStationId);
  if (idx === -1) {
    return { segment: null, fromStation: null, toStation: null, nextIndex: 0 };
  }

  const nextIndex =
    direction === 'outbound'
      ? Math.min(operationalStations.length - 1, idx + 1)
      : Math.max(0, idx - 1);

  const fromStation = operationalStations[idx];
  const toStation = operationalStations[nextIndex];

  if (fromStation.station_id === toStation.station_id) {
    return { segment: null, fromStation, toStation, nextIndex };
  }

  const direct = segments.find(
    (seg) =>
      (seg.from_station_id === fromStation.station_id &&
        seg.to_station_id === toStation.station_id) ||
      (seg.from_station_id === toStation.station_id &&
        seg.to_station_id === fromStation.station_id)
  );

  return {
    segment: direct ?? null,
    fromStation,
    toStation,
    nextIndex,
  };
}

/**
 * Pure helper to record outbound stop arrival timestamps and compute observed hop durations
 * usable as return-leg timetable fallback.
 */
export interface OutboundHopLog {
  arrivals: Record<string, number>;
  hopDurationsSec: Record<string, number>;
}

export function recordStationArrival(
  log: OutboundHopLog,
  fromStationId: string | null,
  arrivedStationId: string,
  timestampMs: number
): OutboundHopLog {
  const nextArrivals = { ...log.arrivals, [arrivedStationId]: timestampMs };
  const nextHops = { ...log.hopDurationsSec };

  if (fromStationId && log.arrivals[fromStationId]) {
    const deltaSec = Math.round((timestampMs - log.arrivals[fromStationId]) / 1000);
    if (deltaSec >= 30 && deltaSec <= 600) {
      const pairKey = [fromStationId, arrivedStationId].sort().join('__');
      nextHops[pairKey] = deltaSec;
    }
  }

  return {
    arrivals: nextArrivals,
    hopDurationsSec: nextHops,
  };
}

export function getObservedOrNominalDuration(
  log: OutboundHopLog,
  fromStationId: string,
  toStationId: string,
  nominalDurationSec: number
): { durationSec: number; source: 'observed_outbound' | 'nominal_timetable' } {
  const pairKey = [fromStationId, toStationId].sort().join('__');
  const observed = log.hopDurationsSec[pairKey];
  if (typeof observed === 'number' && observed >= 30) {
    return { durationSec: observed, source: 'observed_outbound' };
  }
  return { durationSec: nominalDurationSec, source: 'nominal_timetable' };
}

/**
 * Safe URL sanitizer blocking javascript: and data: URIs on dynamic external source links.
 */
export function sanitizeExternalUrl(url: string | undefined | null): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
