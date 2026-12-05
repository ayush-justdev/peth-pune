import React from 'react';
import { TrainFront } from 'lucide-react';
import type { LanguageCode, LineDefinition, StationRecord } from '../types/peth';
import {
  getLineDisplayName,
  getStationDisplayName,
  type UiStrings,
} from '../utils/i18n';

interface RouteBeadTrackProps {
  line: LineDefinition;
  stations: StationRecord[];
  currentStationId: string;
  destinationStationId: string;
  activePassThroughId: string | null;
  progressRatio: number; // 0 to 1 between current and next stop
  language: LanguageCode;
  copy: UiStrings;
  onSelectStation: (stationId: string) => void;
  onTriggerPassThrough?: (stationId: string) => void;
}

export function RouteBeadTrack({
  line,
  stations,
  currentStationId,
  destinationStationId,
  activePassThroughId,
  progressRatio,
  language,
  copy,
  onSelectStation,
  onTriggerPassThrough,
}: RouteBeadTrackProps) {
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const nodeRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  const currentIdx = Math.max(
    0,
    stations.findIndex((s) => s.station_id === currentStationId)
  );

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    const activeNode = nodeRefs.current[currentStationId];
    if (container && activeNode) {
      const targetLeft =
        activeNode.offsetLeft - container.clientWidth / 2 + activeNode.clientWidth / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    }
  }, [currentStationId, line.line_id]);

  const lineLabel = getLineDisplayName(line, language);

  return (
    <div
      className="card-3d rounded-2xl p-4"
      aria-label={`${lineLabel} live route track`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1A1412]">
          <span
            className="w-3 h-3 rounded-full shrink-0 shadow-xs"
            style={{ backgroundColor: line.color }}
            aria-hidden="true"
          />
          <span>{lineLabel}</span>
          <span className="text-[#574C46] font-normal text-xs hidden sm:inline">
            · {line.corridor}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#574C46]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: line.color }}
            />
            {copy.operationalCount} ({stations.filter((s) => s.is_operational).length})
          </span>
          {stations.some((s) => s.is_pass_through) && (
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full border border-dashed border-[#9A3412] bg-[#FFF4EB]" />
              {copy.passThroughCount} ({stations.filter((s) => s.is_pass_through).length})
            </span>
          )}
        </div>
      </div>

      <div ref={scrollContainerRef} className="overflow-x-auto no-scrollbar pb-2 pt-4">
        <div className="relative flex items-start min-w-max px-3">
          {/* Raised 3D Metro Rail Track */}
          <div
            className="rail-3d absolute top-[14px] left-6 right-6 h-2 rounded-full bg-gradient-to-b from-[#EFE0D1] to-[#E2CEBA]"
            aria-hidden="true"
          />
          {/* Completed Extruded 3D Active Rail Fill */}
          <div
            className="rail-3d absolute top-[14px] left-6 h-2 rounded-full transition-all duration-500"
            style={{
              background: `linear-gradient(90deg, #FF6B00 0%, ${line.color} 100%)`,
              width:
                stations.length > 1
                  ? `${Math.min(
                      100,
                      ((currentIdx + progressRatio) / (stations.length - 1)) * 100
                    )}%`
                  : '0%',
            }}
            aria-hidden="true"
          />

          {stations.map((st, idx) => {
            const isCurrent = st.station_id === currentStationId;
            const isDest = st.station_id === destinationStationId;
            const isPassed = idx < currentIdx;
            const isActivePass = st.station_id === activePassThroughId;
            const label = getStationDisplayName(st, language);

            return (
              <div
                key={st.station_id}
                ref={(el) => {
                  nodeRefs.current[st.station_id] = el;
                }}
                className="relative flex flex-col items-center w-[92px] sm:w-[102px] shrink-0"
              >
                {/* Floating 3D Bhagwa Metro Train Badge */}
                {isCurrent && (
                  <div
                    className="btn-3d-bhagwa absolute -top-4 z-20 flex items-center justify-center w-8 h-8 rounded-full transition-transform duration-500 pointer-events-none"
                    style={{
                      transform: `translateX(${Math.round(progressRatio * 48)}px)`,
                    }}
                    title="Active Metro Train"
                  >
                    <TrainFront className="w-4 h-4" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    st.is_pass_through && onTriggerPassThrough
                      ? onTriggerPassThrough(st.station_id)
                      : onSelectStation(st.station_id)
                  }
                  aria-label={`${label}${st.is_pass_through ? ` (${copy.passingNoStop})` : ''}`}
                  className="group relative z-10 flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-lg px-1 cursor-pointer"
                >
                  {/* Extruded 3D Station Pin / Sunken Closed Node */}
                  <span
                    className={`w-7 h-7 mt-0.5 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                      st.is_pass_through
                        ? isActivePass
                          ? 'border-2 border-dashed border-[#FF6B00] bg-[#FFF4EB] shadow-inner'
                          : 'border-2 border-dashed border-[#B5A495] bg-[#FAF2E9] shadow-inner opacity-85'
                        : isCurrent
                          ? 'pin-3d ring-4 ring-[#FF6B00]/25 bg-[#FF6B00] text-white'
                          : isDest
                            ? 'pin-3d ring-3 ring-[#1A1412]/25 bg-[#1A1412] text-white'
                            : isPassed
                              ? 'pin-3d text-white'
                              : 'pin-3d bg-white border-2 border-[#D8C7B7]'
                    }`}
                    style={
                      !st.is_pass_through && isPassed && !isCurrent && !isDest
                        ? { backgroundColor: line.color }
                        : undefined
                    }
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        st.is_pass_through
                          ? 'bg-[#9A3412]/50'
                          : isCurrent || isDest || isPassed
                            ? 'bg-white'
                            : 'bg-[#9A3412]/40'
                      }`}
                    />
                  </span>

                  {/* Station name (Devanagari-safe line height) */}
                  <span
                    className={`mt-2 text-[11px] leading-snug text-center line-clamp-2 w-full ${
                      st.is_pass_through
                        ? 'text-[#7C6D63] italic'
                        : isCurrent
                          ? 'font-bold text-[#9A3412]'
                          : isDest
                            ? 'font-bold text-[#1A1412]'
                            : 'text-[#574C46] font-medium'
                    }`}
                  >
                    {label}
                  </span>

                  {st.is_pass_through && (
                    <span className="mt-0.5 text-[10px] font-semibold text-[#9A3412]">
                      {copy.noStopShort}
                    </span>
                  )}
                  {isDest && !st.is_pass_through && (
                    <span className="mt-0.5 text-[10px] font-bold text-[#1A1412]">
                      {copy.exitShort}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
