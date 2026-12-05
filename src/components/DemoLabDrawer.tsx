import React from 'react';
import {
  Gauge,
  Globe2,
  Play,
  Radio,
  Sliders,
  TrainFront,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  LanguageCode,
  ModeDepth,
  StationRecord,
  TransitMode,
} from '../types/peth';
import { getStationDisplayName, type UiStrings } from '../utils/i18n';

interface DemoLabDrawerProps {
  open: boolean;
  modeOverride: TransitMode | null;
  activeMode: TransitMode;
  modeDepth: ModeDepth;
  simulatedSpeedKmh: number;
  etaSeconds: number;
  segmentDurationSec: number;
  simulateOffline: boolean;
  simulateTunnel: boolean;
  operationalStations: StationRecord[];
  passThroughStations: StationRecord[];
  currentStationId: string;
  activePassThroughId: string | null;
  language: LanguageCode;
  copy: UiStrings;
  onClose: () => void;
  onReplayIntro: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeModeDepth: (depth: ModeDepth) => void;
  onSetModeOverride: (mode: TransitMode | null) => void;
  onSetSimulatedSpeed: (kmh: number) => void;
  onScrubEta: (etaSec: number) => void;
  onJumpToStation: (stationId: string) => void;
  onTriggerPassThrough: (stationId: string | null) => void;
  onToggleOffline: () => void;
  onToggleTunnel: () => void;
}

export function DemoLabDrawer({
  open,
  modeOverride,
  activeMode,
  modeDepth,
  simulatedSpeedKmh,
  etaSeconds,
  segmentDurationSec,
  simulateOffline,
  simulateTunnel,
  operationalStations,
  passThroughStations,
  currentStationId,
  activePassThroughId,
  language,
  copy,
  onClose,
  onReplayIntro,
  onChangeLanguage,
  onChangeModeDepth,
  onSetModeOverride,
  onSetSimulatedSpeed,
  onScrubEta,
  onJumpToStation,
  onTriggerPassThrough,
  onToggleOffline,
  onToggleTunnel,
}: DemoLabDrawerProps) {
  if (!open) return null;

  const activeModeLabel =
    activeMode === 'station'
      ? copy.modeStation
      : activeMode === 'in_train'
        ? copy.modeInTrain
        : copy.modeExit;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.demoLabTitle}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
    >
      <div className="glass-3d-modal w-full max-w-md h-full overflow-y-auto flex flex-col">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-5 py-4 border-b border-[#F1E6DA] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFF4EB] border border-[#F2D5B8] text-[#FF6B00] flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#1A1412] truncate">
                {copy.demoLabTitle}
              </h2>
              <p className="text-xs text-[#574C46]">
                {copy.demoLabSubtitle} · <strong>{activeModeLabel}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Demo Lab"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#FFF4EB] text-[#574C46] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 flex-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {/* Quick Judge Actions: 3D Intro Replay + Tourist/Commuter + EN/HI/MR */}
          <div className="card-3d-saffron rounded-2xl p-4 space-y-3">
            <p className="text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5" />
              {copy.demoSectionQuick}
            </p>

            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayIntro();
              }}
              className="btn-3d-bhagwa w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{copy.replayMetroIntro}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeModeDepth('tourist')}
                className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                  modeDepth === 'tourist' ? 'btn-3d-dark' : 'btn-3d-cream text-[#574C46]'
                }`}
              >
                {copy.tourist}
              </button>
              <button
                type="button"
                onClick={() => onChangeModeDepth('commuter')}
                className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                  modeDepth === 'commuter' ? 'btn-3d-dark' : 'btn-3d-cream text-[#574C46]'
                }`}
              >
                {copy.commuter}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'hi', label: 'हिन्दी' },
                  { code: 'mr', label: 'मराठी' },
                ] as Array<{ code: LanguageCode; label: string }>
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeLanguage(item.code)}
                  className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer ${
                    language === item.code ? 'btn-3d-bhagwa' : 'btn-3d-cream text-[#574C46]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Mode Override */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#9A3412]">{copy.demoSectionMode}</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: null, label: copy.demoAutoGps },
                  { id: 'station', label: copy.modeStation },
                  { id: 'in_train', label: copy.modeInTrain },
                  { id: 'exit', label: copy.modeExit },
                ] as Array<{ id: TransitMode | null; label: string }>
              ).map((opt) => {
                const selected = modeOverride === opt.id;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onSetModeOverride(opt.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      selected ? 'btn-3d-bhagwa' : 'btn-3d-cream text-[#1A1412]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Speed Simulation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                {copy.demoSectionSpeed}
              </p>
              <span className="font-mono-tabular text-xs font-bold text-[#1A1412]">
                {simulatedSpeedKmh} km/h
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onSetSimulatedSpeed(0)}
                className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                  simulatedSpeedKmh < 5 ? 'btn-3d-dark' : 'btn-3d-cream text-[#574C46]'
                }`}
              >
                {copy.demoSpeedStation}
              </button>
              <button
                type="button"
                onClick={() => onSetSimulatedSpeed(38)}
                className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer ${
                  simulatedSpeedKmh >= 30 ? 'btn-3d-dark' : 'btn-3d-cream text-[#574C46]'
                }`}
              >
                {copy.demoSpeedTrain}
              </button>
            </div>
          </div>

          {/* 3. Segment ETA Countdown Scrubber */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="eta-scrubber" className="text-xs font-bold text-[#9A3412]">
                {copy.demoSectionEta}
              </label>
              <span className="font-mono-tabular text-xs font-bold text-[#1A1412]">
                {etaSeconds}
                {copy.secUnit} / {segmentDurationSec}
                {copy.secUnit}
              </span>
            </div>
            <input
              id="eta-scrubber"
              type="range"
              min={0}
              max={Math.max(45, segmentDurationSec)}
              value={etaSeconds}
              onChange={(e) => onScrubEta(Number(e.target.value))}
              className="w-full accent-[#FF6B00]"
            />
            <div className="flex gap-2">
              {[45, 18, 10, 5, 0].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onScrubEta(sec)}
                  className="btn-3d-cream flex-1 min-h-[36px] rounded-lg font-mono-tabular text-xs font-bold text-[#1A1412] cursor-pointer"
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* 4. Environment Resilience Toggles (Offline & Tunnel Mode) */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#9A3412]">{copy.demoSectionResilience}</p>

            <button
              type="button"
              onClick={onToggleOffline}
              aria-pressed={simulateOffline}
              className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl text-left flex items-center justify-between gap-3 cursor-pointer ${
                simulateOffline ? 'btn-3d-bhagwa' : 'btn-3d-cream text-[#1A1412]'
              }`}
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold">
                <WifiOff className="w-4 h-4 shrink-0" />
                {copy.demoOfflineToggle}
              </span>
              <span className="text-xs font-bold">
                {simulateOffline ? copy.demoOn : copy.demoOff}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTunnel}
              aria-pressed={simulateTunnel}
              className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl text-left flex items-center justify-between gap-3 cursor-pointer ${
                simulateTunnel ? 'btn-3d-dark' : 'btn-3d-cream text-[#1A1412]'
              }`}
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold">
                <Radio className="w-4 h-4 shrink-0" />
                {copy.demoTunnelToggle}
              </span>
              <span className="text-xs font-bold">
                {simulateTunnel ? copy.demoOn : copy.demoOff}
              </span>
            </button>
          </div>

          {/* 5. Trigger Closed Pass-Through Stations */}
          {passThroughStations.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#9A3412]">{copy.demoSectionPassThrough}</p>
                {activePassThroughId && (
                  <button
                    type="button"
                    onClick={() => onTriggerPassThrough(null)}
                    className="text-xs font-bold text-[#574C46] underline cursor-pointer"
                  >
                    {copy.demoClear}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {passThroughStations.map((st) => {
                  const active = activePassThroughId === st.station_id;
                  return (
                    <button
                      key={st.station_id}
                      type="button"
                      onClick={() => onTriggerPassThrough(active ? null : st.station_id)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#FFF4EB] border-[#FF6B00] text-[#9A3412] shadow-xs'
                          : 'bg-white border-dashed border-[#D8C7B7] text-[#574C46] hover:bg-[#FFF4EB]'
                      }`}
                    >
                      <span>{getStationDisplayName(st, language)}</span>
                      <span className="text-[11px] opacity-80">{copy.demoPassThroughTag}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. Jump to any Operational Stop */}
          <div className="space-y-2">
            <label
              htmlFor="sim-jump-station"
              className="text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5"
            >
              <TrainFront className="w-3.5 h-3.5" />
              {copy.demoSectionJump} ({operationalStations.length})
            </label>
            <select
              id="sim-jump-station"
              value={currentStationId}
              onChange={(e) => onJumpToStation(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E6D5C3] text-sm font-bold text-[#1A1412]"
            >
              {operationalStations.map((st, idx) => (
                <option key={st.station_id} value={st.station_id}>
                  {idx + 1}. {getStationDisplayName(st, language)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
