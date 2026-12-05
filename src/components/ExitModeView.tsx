import React, { useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  ExternalLink,
  Footprints,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  GeoStatus,
  LanguageCode,
  LineDefinition,
  LiveLocationState,
  ModeDepth,
  NearbyResponse,
  StationRecord,
} from '../types/peth';
import {
  formatDistanceLabel,
  getLineDisplayName,
  getStationDisplayName,
  type NearbyCategoryKey,
  type UiStrings,
} from '../utils/i18n';
import { haversineMeters, sanitizeExternalUrl } from '../utils/transit';

const RADIUS_OPTIONS = [200, 500, 1000, 2000] as const;
const CATEGORY_OPTIONS: readonly NearbyCategoryKey[] = [
  'Food',
  'ATM',
  'Hospital',
  'Bus/Auto',
  'Heritage',
  'Parks',
  'Shopping',
];

interface ExitModeViewProps {
  line: LineDefinition;
  station: StationRecord;
  modeDepth: ModeDepth;
  language: LanguageCode;
  copy: UiStrings;
  radiusMeters: number;
  category: string;
  nearbyData: NearbyResponse | null;
  loading: boolean;
  geoStatus: GeoStatus;
  liveLocation: LiveLocationState | null;
  onRefreshLocation: () => void;
  onChangeRadius: (radius: number) => void;
  onChangeCategory: (category: string) => void;
  onCustomNearbyQuery: (query: string) => void;
  onSpeakSummary: (text: string) => void;
}

export function ExitModeView({
  line,
  station,
  modeDepth,
  language,
  copy,
  radiusMeters,
  category,
  nearbyData,
  loading,
  geoStatus,
  liveLocation,
  onRefreshLocation,
  onChangeRadius,
  onChangeCategory,
  onCustomNearbyQuery,
  onSpeakSummary,
}: ExitModeViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setSearchError(copy.exitSearchEmptyError);
      return;
    }
    setSearchError(null);
    onCustomNearbyQuery(trimmed);
  };

  const priorityCats: NearbyCategoryKey[] =
    modeDepth === 'tourist' ? ['Heritage', 'Food'] : ['Bus/Auto', 'ATM', 'Food'];

  return (
    <section aria-label="Exit Mode Nearby Discovery" className="space-y-5">
      {/* 3D Exit Header + Radius & Category Selectors */}
      <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#574C46]">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: line.color }}
                aria-hidden="true"
              />
              <span className="font-bold text-[#1A1412]">
                {getLineDisplayName(line, language)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9A3412] font-bold">{copy.postExitGuide}</span>
            </div>
            <h1 className="mt-1 font-wordmark text-2xl sm:text-3xl text-[#1A1412]">
              {copy.aroundStation} {getStationDisplayName(station, language)}
            </h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A3412]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>
                {modeDepth === 'tourist'
                  ? copy.touristExitHighlight
                  : copy.commuterExitHighlight}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onRefreshLocation}
            className="btn-3d-cream min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shrink-0"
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
                ? `${copy.gpsLiveLabel} · ${formatDistanceLabel(
                    haversineMeters(
                      liveLocation.lat,
                      liveLocation.lng,
                      station.station_lat,
                      station.station_lng
                    ),
                    language
                  )}`
                : geoStatus === 'locating'
                  ? copy.gpsLocating
                  : geoStatus === 'denied'
                    ? copy.gpsDenied
                    : copy.gpsEnable}
            </span>
          </button>
        </div>

        {/* Radius Selector (200m, 500m, 1km, 2km) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#574C46] mr-1">{copy.walkingRadius}:</span>
          <div className="inline-flex items-center p-1 rounded-2xl bg-[#FFF4EB] border border-[#F1E6DA] shadow-inner">
            {RADIUS_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChangeRadius(r)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl font-mono-tabular text-xs font-bold transition-all cursor-pointer ${
                  radiusMeters === r
                    ? 'btn-3d-bhagwa'
                    : 'text-[#574C46] hover:text-[#1A1412]'
                }`}
              >
                {formatDistanceLabel(r, language)}
              </button>
            ))}
          </div>
        </div>

        {/* 7 Translated Category Filter Chips */}
        <div className="flex flex-wrap gap-2" role="group" aria-label={copy.aroundStation}>
          {CATEGORY_OPTIONS.map((cat) => {
            const selected = category === cat;
            const isPriority = priorityCats.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChangeCategory(cat)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'btn-3d-dark'
                    : isPriority
                      ? 'btn-3d-cream text-[#9A3412] border-[#FF6B00]/50'
                      : 'bg-[#FFFDF9] text-[#574C46] border border-[#E6D5C3] hover:bg-[#FFF4EB]'
                }`}
              >
                {copy.categories[cat]}
              </button>
            );
          })}
        </div>

        {/* Grounded Local Search Form */}
        <form onSubmit={handleSubmit} className="pt-1">
          <label htmlFor="exit-nearby-search" className="sr-only">
            {copy.exitSearchPlaceholder}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E7F74] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="exit-nearby-search"
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (searchError) setSearchError(null);
                }}
                placeholder={copy.exitSearchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#E6D5C3] text-sm text-[#1A1412] placeholder:text-[#8E7F74] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-3d-bhagwa min-h-[44px] px-4 rounded-xl text-sm font-bold cursor-pointer shrink-0"
            >
              {copy.exitSearchBtn}
            </button>
          </div>
          {searchError && (
            <p className="mt-1.5 text-xs font-semibold text-[#9A3412]" role="alert">
              {searchError}
            </p>
          )}
        </form>
      </div>

      {/* 3D Grounded Spoken Summary Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1A1412] to-[#322119] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_14px_30px_-10px_rgba(26,20,18,0.45)] border border-[#FF6B00]/30">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#FDBA74]">
            <Compass className="w-4 h-4" />
            <span>{copy.groundedExitOrientation}</span>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-white/95">
            {loading
              ? copy.scanningNearby
              : nearbyData?.summary ||
                `${copy.aroundStation} ${getStationDisplayName(station, language)}`}
          </p>
        </div>
        {nearbyData?.summary && !loading && (
          <button
            type="button"
            onClick={() => onSpeakSummary(nearbyData.summary)}
            className="btn-3d-bhagwa min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>{copy.listenBtn}</span>
          </button>
        )}
      </div>

      {/* Main Grid: Place Cards + Neighbourhood Heritage Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 space-y-3">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 rounded-2xl bg-white border border-[#F1E6DA] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(nearbyData?.places ?? []).map((place) => {
                const walkHref = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=walking`;
                const safeMaps = sanitizeExternalUrl(place.maps_url) ?? walkHref;
                const catLabel =
                  copy.categories[place.category as NearbyCategoryKey] || place.category;
                return (
                  <article
                    key={place.id}
                    className="card-3d rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#1A1412] leading-snug">
                          {place.name}
                        </h3>
                        <span className="font-mono-tabular text-xs font-bold text-[#9A3412] shrink-0">
                          {place.walk_minutes} {copy.minUnit}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#574C46]">
                        <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold">
                          <Footprints className="w-3.5 h-3.5 text-[#FF6B00]" />
                          {formatDistanceLabel(place.distance_m, language)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{catLabel}</span>
                        {place.open_now !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                place.open_now
                                  ? 'text-emerald-700 font-bold'
                                  : 'text-rose-700 font-semibold'
                              }
                            >
                              {place.open_now ? copy.openNow : copy.closedNow}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-[#574C46] line-clamp-2">{place.address}</p>
                    </div>

                    <div className="pt-2.5 border-t border-[#F1E6DA] flex items-center justify-between gap-2">
                      <a
                        href={safeMaps}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#574C46] hover:text-[#9A3412] inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{copy.mapsSource}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>

                      <a
                        href={walkHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-3d-bhagwa min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1"
                      >
                        <span>{copy.walkBtn}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* 3D Exit Neighbourhood Heritage Then-vs-Now Card */}
        <aside className="lg:col-span-4 card-3d-saffron rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
            <ShieldCheck className="w-4 h-4" />
            <span>{copy.thenVsNow}</span>
          </div>

          {nearbyData?.heritageFact ? (
            <>
              <h2 className="font-display text-lg font-bold text-[#1A1412]">
                {nearbyData.heritageFact.title[language] || nearbyData.heritageFact.title.en}
              </h2>
              <div className="space-y-2.5 text-xs leading-relaxed">
                <div className="puneri-paper-then rounded-xl p-3.5">
                  <p className="font-bold text-[#9A3412] mb-1">{copy.thenLabel}</p>
                  <p className="font-then text-sm leading-relaxed text-[#1A1412]">
                    {nearbyData.heritageFact.then_text[language] ||
                      nearbyData.heritageFact.then_text.en}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-[#F1E6DA] shadow-xs">
                  <p className="font-bold text-[#1A1412] mb-0.5">{copy.nowLabel}</p>
                  <p className="text-[#574C46]">
                    {nearbyData.heritageFact.now_text[language] ||
                      nearbyData.heritageFact.now_text.en}
                  </p>
                </div>
              </div>
              {sanitizeExternalUrl(nearbyData.heritageFact.source_url) && (
                <a
                  href={sanitizeExternalUrl(nearbyData.heritageFact.source_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#9A3412] hover:underline pt-1"
                >
                  <span>
                    {copy.sourcePrefix}: {nearbyData.heritageFact.source_title}
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              )}
            </>
          ) : (
            <p className="text-sm text-[#574C46]">
              {station.landmark_name} · {getStationDisplayName(station, language)}
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
