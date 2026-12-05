import React from 'react';
import {
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  Direction,
  GeoStatus,
  LanguageCode,
  LineDefinition,
  LiveLocationState,
  StationRecord,
} from '../types/peth';
import {
  formatDistanceLabel,
  getLineDisplayName,
  getStationDisplayName,
  type UiStrings,
} from '../utils/i18n';
import { haversineMeters, sanitizeExternalUrl } from '../utils/transit';
import { WadaArchDivider } from './PuneriMotifs';

interface StationModeViewProps {
  line: LineDefinition;
  stations: StationRecord[];
  currentStation: StationRecord;
  destinationStationId: string;
  direction: Direction;
  language: LanguageCode;
  copy: UiStrings;
  nextTrainSec: number;
  geoStatus: GeoStatus;
  liveLocation: LiveLocationState | null;
  onRefreshLocation: () => void;
  onSelectStation: (stationId: string) => void;
  onSelectDestination: (stationId: string) => void;
  onToggleDirection: (dir: Direction) => void;
  onExploreAround: () => void;
}

export function StationModeView({
  line,
  stations,
  currentStation,
  destinationStationId,
  direction,
  language,
  copy,
  nextTrainSec,
  geoStatus,
  liveLocation,
  onRefreshLocation,
  onSelectStation,
  onSelectDestination,
  onToggleDirection,
  onExploreAround,
}: StationModeViewProps) {
  const operationalStations = stations.filter((s) => s.is_operational);
  const isInterchange = currentStation.interchange_lines.length >= 3;
  const isTier3 =
    currentStation.tier === 3 || currentStation.station_verification_status === 'live_grounded';

  const safeLandmarkUrl = sanitizeExternalUrl(currentStation.landmark_url);
  const safeStationUrl = sanitizeExternalUrl(currentStation.station_url);

  const nextTrainMin = Math.floor(nextTrainSec / 60);
  const nextTrainRem = nextTrainSec % 60;
  const lineDisplay = getLineDisplayName(line, language);

  return (
    <section aria-label="Station Mode Orientation" className="space-y-5">
      {/* 3D Destination Selector Card */}
      <div className="card-3d rounded-3xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#9A3412]">{copy.welcomeMicro}</p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1A1412]">
              {copy.whereGettingOff}
            </h2>
          </div>

          {/* 3D Direction Segmented Control */}
          <div
            role="group"
            aria-label="Travel Direction"
            className="inline-flex items-center p-1 rounded-2xl bg-[#FFF4EB] border border-[#F1E6DA] self-start lg:self-auto shadow-inner"
          >
            <button
              type="button"
              onClick={() => onToggleDirection('outbound')}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                direction === 'outbound'
                  ? 'btn-3d-bhagwa'
                  : 'text-[#574C46] hover:text-[#1A1412]'
              }`}
            >
              {line.line_id === 'PMR-L3' ? copy.outboundLabel : copy.outboundShort}
            </button>
            <button
              type="button"
              onClick={() => onToggleDirection('inbound')}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                direction === 'inbound'
                  ? 'btn-3d-bhagwa'
                  : 'text-[#574C46] hover:text-[#1A1412]'
              }`}
            >
              {line.line_id === 'PMR-L3' ? copy.inboundLabel : copy.inboundShort}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="block">
            <span className="block text-xs font-semibold text-[#574C46] mb-1.5">
              {copy.boardingStation}
            </span>
            <select
              value={currentStation.station_id}
              onChange={(e) => onSelectStation(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#E6D5C3] text-sm font-bold text-[#1A1412] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            >
              {operationalStations.map((st) => (
                <option key={st.station_id} value={st.station_id}>
                  {getStationDisplayName(st, language)}
                  {st.interchange_lines.length >= 3 ? ` ${copy.interchangeStar}` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#574C46] mb-1.5">
              {copy.destinationStop}
            </span>
            <select
              value={destinationStationId}
              onChange={(e) => onSelectDestination(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#E6D5C3] text-sm font-bold text-[#1A1412] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            >
              {operationalStations.map((st) => (
                <option key={st.station_id} value={st.station_id}>
                  {getStationDisplayName(st, language)}
                  {st.interchange_lines.length >= 3 ? ` ${copy.interchangeStar}` : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Main 2-Column 3D Station Card + Interchange / Around Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Primary 3D Station Orientation Card */}
        <div className="lg:col-span-7 card-3d rounded-3xl p-6 flex flex-col justify-between">
          <div>
            {/* Line Indicator (color dot + full line name) & Verification Metadata */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#574C46]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1A1412]">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: line.color }}
                  aria-hidden="true"
                />
                {lineDisplay}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#9A3412]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isTier3
                  ? copy.liveGroundedUnverified
                  : currentStation.station_verification_status === 'verified'
                    ? copy.verifiedCoords
                    : copy.partiallyVerified}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {currentStation.elevated_or_underground === 'underground'
                  ? copy.undergroundStation
                  : copy.elevatedStation}
              </span>
            </div>

            {/* Trilingual Station Names */}
            <h1 className="mt-3 font-wordmark text-2xl sm:text-3xl text-[#1A1412] tracking-tight">
              {getStationDisplayName(currentStation, language)}
            </h1>
            <p className="mt-1.5 text-sm text-[#574C46]">
              <span className="text-xs font-bold text-[#9A3412] mr-1">मराठी</span>
              {currentStation.marathi_name}
              <span className="mx-2 text-[#D8C7B7]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-bold text-[#9A3412] mr-1">हिन्दी</span>
              {currentStation.hindi_name}
              {language !== 'en' && (
                <>
                  <span className="mx-2 text-[#D8C7B7]" aria-hidden="true">
                    ·
                  </span>
                  {currentStation.english_name}
                </>
              )}
            </p>

            {currentStation.notes && (
              <p className="mt-3.5 text-sm leading-relaxed text-[#574C46]">
                {currentStation.notes}
              </p>
            )}

            <WadaArchDivider className="my-4" />

            {/* Nearest Landmark & Maps Link */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-1" />
                <div>
                  <p className="text-xs font-semibold text-[#574C46]">{copy.primaryLandmark}</p>
                  <p className="text-sm font-bold text-[#1A1412]">
                    {currentStation.landmark_name}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {safeLandmarkUrl && (
                  <a
                    href={safeLandmarkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-cream min-h-[40px] px-3 py-2 rounded-xl text-[#9A3412] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>{copy.googleMaps}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {safeStationUrl && (
                  <a
                    href={safeStationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E6D5C3] hover:bg-[#FFFDF9] text-[#574C46] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>{copy.stationPin}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Automatic Next Train & GPS Tracking Footer */}
          <div className="mt-6 pt-5 border-t border-[#F1E6DA] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF4EB] border border-[#F2D5B8] text-[#9A3412] flex items-center justify-center shrink-0 shadow-xs">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#574C46]">{copy.nextTrain}</p>
                <p className="font-mono-tabular text-lg font-bold text-[#1A1412]">
                  {nextTrainMin}:{String(nextTrainRem).padStart(2, '0')} {copy.minUnit}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshLocation}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A3412] hover:underline cursor-pointer text-left"
            >
              <Navigation
                className={`w-4 h-4 shrink-0 ${
                  geoStatus === 'active'
                    ? 'text-emerald-600'
                    : geoStatus === 'locating'
                      ? 'text-[#FF6B00] animate-pulse'
                      : 'text-[#FF6B00]'
                }`}
              />
              <span>
                {geoStatus === 'active' && liveLocation
                  ? `${copy.gpsLiveLabel}: ${liveLocation.lat.toFixed(4)}°N, ${liveLocation.lng.toFixed(4)}°E (${formatDistanceLabel(
                      haversineMeters(
                        liveLocation.lat,
                        liveLocation.lng,
                        currentStation.station_lat,
                        currentStation.station_lng
                      ),
                      language
                    )} ${copy.gpsFromStation})`
                  : geoStatus === 'locating'
                    ? copy.gpsLocating
                    : geoStatus === 'denied'
                      ? `${copy.gpsDenied} · ${copy.gpsRefresh}`
                      : copy.autoTrackingNote}
              </span>
            </button>
          </div>
        </div>

        {/* Right Column: District Court 3-Line Interchange Spotlight OR Pre-Boarding 3D Card */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {isInterchange ? (
            <div
              data-testid="interchange-spotlight"
              className="card-3d-saffron rounded-3xl p-6 flex-1 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#9A3412]">
                  <Sparkles className="w-4 h-4" />
                  <span>{copy.interchangeHub}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#1A1412]">
                  {copy.districtCourtTitle}
                </h2>
                <p className="mt-1.5 text-sm text-[#574C46]">{copy.districtCourtDesc}</p>

                {/* Custom SVG 3-Line Convergence Diagram */}
                <div className="mt-4 rounded-2xl bg-white border border-[#F1E6DA] p-4 shadow-inner">
                  <svg
                    viewBox="0 0 320 118"
                    className="w-full h-auto"
                    role="img"
                    aria-label={copy.districtCourtTitle}
                  >
                    <path
                      d="M18 24 C95 24, 120 58, 160 58"
                      stroke="#E91E63"
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M18 94 C95 94, 120 58, 160 58 L302 94"
                      stroke="#7B2CBF"
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M18 58 L302 58"
                      stroke="#0096C7"
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle
                      cx="160"
                      cy="58"
                      r="15"
                      fill="#FF6B00"
                      stroke="#FFFDF9"
                      strokeWidth="4"
                    />
                    <circle cx="160" cy="58" r="5" fill="#FFFFFF" />
                    <text x="16" y="14" fontSize="10" fontWeight="700" fill="#E91E63">
                      {language === 'mr'
                        ? 'पिंक लाईन • मार्ग ३'
                        : language === 'hi'
                          ? 'पिंक लाइन • लाइन 3'
                          : 'Pink Line · Line 3'}
                    </text>
                    <text x="16" y="48" fontSize="10" fontWeight="700" fill="#0096C7">
                      {language === 'mr'
                        ? 'अ‍ॅक्वा लाईन • मार्ग २'
                        : language === 'hi'
                          ? 'एक्वा लाइन • लाइन 2'
                          : 'Aqua Line · Line 2'}
                    </text>
                    <text x="16" y="112" fontSize="10" fontWeight="700" fill="#7B2CBF">
                      {language === 'mr'
                        ? 'पर्पल लाईन • मार्ग १'
                        : language === 'hi'
                          ? 'पर्पल लाइन • लाइन 1'
                          : 'Purple Line · Line 1'}
                    </text>
                    <text x="192" y="20" fontSize="10" fontWeight="700" fill="#1A1412">
                      {copy.districtCourtHubLabel}
                    </text>
                  </svg>
                </div>
              </div>

              <button
                type="button"
                onClick={onExploreAround}
                className="btn-3d-cream mt-4 min-h-[44px] w-full px-4 py-2.5 rounded-xl text-[#9A3412] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>{copy.whatsAround}</span>
              </button>
            </div>
          ) : (
            <div className="card-3d rounded-3xl p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold text-[#9A3412]">{copy.whatsAround}</p>
                <h2 className="mt-1.5 font-display text-lg font-bold text-[#1A1412]">
                  {copy.preBoardingOrientation}
                </h2>
                <p className="mt-2 text-sm text-[#574C46] leading-relaxed">
                  {copy.preBoardingDescPrefix}{' '}
                  <strong className="text-[#1A1412]">
                    {getStationDisplayName(currentStation, language)}
                  </strong>{' '}
                  {copy.preBoardingDescSuffix}
                </p>

                <div className="mt-4 space-y-2.5 text-xs text-[#574C46] border-t border-[#F1E6DA] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <span>{copy.stationPlusCode}</span>
                    <span className="font-mono-tabular font-bold text-[#1A1412]">
                      {currentStation.station_plus_code || 'Pune Metro'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>{copy.coordinateReference}</span>
                    <span className="font-mono-tabular text-[#1A1412]">
                      {currentStation.station_lat.toFixed(4)}°N,{' '}
                      {currentStation.station_lng.toFixed(4)}°E
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>{copy.corridorRideTime}</span>
                    <span className="font-mono-tabular font-bold text-[#1A1412]">
                      ~{line.total_ride_minutes} {copy.minUnit}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onExploreAround}
                className="btn-3d-cream mt-5 min-h-[44px] w-full px-4 py-2.5 rounded-xl text-[#9A3412] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>{copy.whatsAround}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
