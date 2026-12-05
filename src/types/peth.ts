export type LanguageCode = 'en' | 'hi' | 'mr';
export type TransitMode = 'station' | 'in_train' | 'exit';
export type ModeDepth = 'tourist' | 'commuter';
export type Direction = 'outbound' | 'inbound';
export type FallbackTier = 'live_gemini' | 'cached_pack' | 'station_card';
export type GeoStatus = 'idle' | 'locating' | 'active' | 'denied' | 'unavailable' | 'error';

export interface LiveLocationState {
  lat: number;
  lng: number;
  accuracyM: number | null;
  speedMps: number | null;
  updatedAtMs: number;
  nearestStationId: string | null;
  nearestDistanceM: number | null;
}

export interface StationRecord {
  station_id: string;
  line_id: string;
  english_name: string;
  marathi_name: string;
  hindi_name: string;
  station_lat: number;
  station_lng: number;
  station_url: string;
  station_place_id?: string;
  station_plus_code?: string;
  landmark_name: string;
  landmark_lat?: number;
  landmark_lng?: number;
  landmark_url: string;
  landmark_place_id?: string;
  station_verification_status: 'verified' | 'partially_verified' | 'live_grounded';
  landmark_verification_status?: 'verified' | 'partially_verified' | 'live_grounded';
  first_pass_evidence?: string;
  second_pass_evidence?: string;
  notes?: string;
  station_coordinate_source?: string;
  landmark_coordinate_source?: string;
  is_operational: boolean;
  is_pass_through: boolean;
  elevated_or_underground: 'elevated' | 'underground';
  interchange_lines: string[];
  tier: 1 | 2 | 3;
}

export interface LineDefinition {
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
  operational_station_ids: string[];
  closed_pass_through_ids: string[];
}

export interface SegmentRecord {
  segment_id: string;
  line_id: string;
  from_station_id: string;
  to_station_id: string;
  pass_through_station_ids: string[];
  nominal_duration_sec: number;
  distance_m: number;
  elevated_or_underground: 'elevated' | 'underground';
}

export interface LocalizedText {
  en: string;
  hi: string;
  mr: string;
}

export interface FactItem {
  fact_id: string;
  title: LocalizedText;
  text: LocalizedText;
  then_text: LocalizedText;
  now_text: LocalizedText;
  source_title: string;
  source_url: string;
  place_id?: string;
  verified: boolean;
  pass_through_anchor?: string;
}

export interface SegmentFactPack {
  segment_id: string;
  facts: FactItem[];
}

export interface LandmarkItem {
  id: string;
  era: string;
  layer: string;
  nearest_station: string;
  name: LocalizedText;
  summary: LocalizedText;
  then_vs_now: {
    then: string;
    now: string;
    then_localized?: LocalizedText;
    now_localized?: LocalizedText;
  };
  source_title: string;
  source_url: string;
}

export interface NarrationSentence {
  text: string;
  fact_id: string;
  source_title: string;
  source_url: string;
  then_text: string;
  now_text: string;
  verified: boolean;
}

export interface NarrationResponse {
  sentences: NarrationSentence[];
  closing_line: string;
  wordBudget: number;
  source: 'gemini_live' | 'cached_pack';
  model?: string;
  latencyMs?: number;
}

export interface SourceChip {
  title: string;
  url: string;
  kind: 'web' | 'maps' | 'verified';
}

export interface QueryResponse {
  answer: string;
  sources: SourceChip[];
  latencyMs: number;
  grounded: boolean;
}

export interface ReceiptsResponse {
  query: string;
  grounded: {
    answer: string;
    sources: SourceChip[];
    latencyMs: number;
    verified: boolean;
  };
  ungrounded: {
    answer: string;
    latencyMs: number;
    warning: string;
  };
}

export interface NearbyPlace {
  id: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  distance_m: number;
  walk_minutes: number;
  open_now: boolean | null;
  rating?: number;
  maps_url: string;
  source: 'places_api' | 'gemini_maps' | 'curated_fallback';
}

export interface NearbyResponse {
  summary: string;
  places: NearbyPlace[];
  heritageFact: FactItem | null;
  sources: SourceChip[];
}

export interface BootstrapPayload {
  metadata: {
    corridor: string;
    version: string;
    attribution: string;
  };
  lines: LineDefinition[];
  stations: StationRecord[];
  segments: SegmentRecord[];
  landmarks: LandmarkItem[];
  packs: Record<string, FactItem[]>;
}
