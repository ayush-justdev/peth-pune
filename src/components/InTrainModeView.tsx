import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FlipHorizontal2,
  GitBranch,
  Pause,
  Play,
  Scale,
  Send,
  ShieldCheck,
  SkipForward,
  Type as TypeIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  FallbackTier,
  LandmarkItem,
  LanguageCode,
  LineDefinition,
  ModeDepth,
  NarrationSentence,
  QueryResponse,
  StationRecord,
} from '../types/peth';
import {
  formatDistanceLabel,
  getStationDisplayName,
  type UiStrings,
} from '../utils/i18n';
import { CLOSING_RESERVE_SEC, sanitizeExternalUrl } from '../utils/transit';
import { MetroWindowStrip } from './MetroWindowStrip';
import { BhagwaWaveform } from './PuneriMotifs';
import { RouteBeadTrack } from './RouteBeadTrack';

interface InTrainModeViewProps {
  line: LineDefinition;
  allLineStations: StationRecord[];
  currentStation: StationRecord;
  nextStation: StationRecord | null;
  destinationStationId: string;
  activePassThroughStation: StationRecord | null;
  etaSeconds: number;
  segmentDurationSec: number;
  distanceRemainingM: number;
  durationSource: 'observed_outbound' | 'nominal_timetable';
  isTunnelMode: boolean;
  modeDepth: ModeDepth;
  landmarks: LandmarkItem[];
  discoveredLandmarkIds: string[];
  language: LanguageCode;
  copy: UiStrings;
  sentences: NarrationSentence[];
  activeSentenceIndex: number;
  closingLine: string;
  wordBudget: number;
  isPlaying: boolean;
  isMuted: boolean;
  captionLarge: boolean;
  fallbackTier: FallbackTier;
  offlineCountdownSec: number;
  audioProvider: string;
  queryResult: QueryResponse | null;
  queryLoading: boolean;
  autoStartCamera: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onNextSentence: () => void;
  onToggleCaptionSize: () => void;
  onSelectStation: (stationId: string) => void;
  onTriggerPassThrough: (stationId: string) => void;
  onSubmitQuery: (query: string, imageBase64?: string) => void;
  onOpenReceipts: (seedQuery?: string) => void;
  onOpenLandmark: (landmarkId: string) => void;
}

export function InTrainModeView({
  line,
  allLineStations,
  currentStation,
  nextStation,
  destinationStationId,
  activePassThroughStation,
  etaSeconds,
  segmentDurationSec,
  distanceRemainingM,
  durationSource,
  isTunnelMode,
  modeDepth,
  landmarks,
  discoveredLandmarkIds,
  language,
  copy,
  sentences,
  activeSentenceIndex,
  closingLine,
  wordBudget,
  isPlaying,
  isMuted,
  captionLarge,
  fallbackTier,
  offlineCountdownSec,
  audioProvider,
  queryResult,
  queryLoading,
  autoStartCamera,
  onTogglePlay,
  onToggleMute,
  onNextSentence,
  onToggleCaptionSize,
  onSelectStation,
  onTriggerPassThrough,
  onSubmitQuery,
  onOpenReceipts,
  onOpenLandmark,
}: InTrainModeViewProps) {
  const [showThen, setShowThen] = useState(true);
  const [commuterHistoryExpanded, setCommuterHistoryExpanded] = useState(false);
  const [customQuery, setCustomQuery] = useState('');
  const [snapPreview, setSnapPreview] = useState<string | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const askInputRef = useRef<HTMLInputElement | null>(null);

  const activeSentence = sentences[activeSentenceIndex] ?? sentences[0] ?? null;
  const isInClosingReserve = etaSeconds <= CLOSING_RESERVE_SEC;
  const progressRatio = Math.min(
    1,
    Math.max(0, 1 - etaSeconds / Math.max(1, segmentDurationSec))
  );

  // SVG Countdown Ring math
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - etaSeconds / Math.max(1, segmentDurationSec));

  const nextIsInterchange = (nextStation?.interchange_lines?.length ?? 0) >= 3;
  const activeSourceUrl = sanitizeExternalUrl(activeSentence?.source_url);

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customQuery.trim();
    if (!trimmed) {
      setQueryError(copy.askEmptyError);
      return;
    }
    setQueryError(null);
    onSubmitQuery(trimmed, snapPreview ?? undefined);
  };

  const handleCameraSnap = (dataUrl: string) => {
    setSnapPreview(dataUrl);
    const defaultPrompt =
      language === 'mr'
        ? 'माझ्या मेट्रो खिडकीबाहेर काय दिसत आहे आणि या परिसराचा इतिहास काय आहे?'
        : language === 'hi'
          ? 'मेरी मेट्रो खिड़की के बाहर क्या दिख रहा है और इस क्षेत्र का इतिहास क्या है?'
          : 'What landmark or neighbourhood is visible outside my Pune Metro window here?';
    setCustomQuery(defaultPrompt);
    onSubmitQuery(defaultPrompt, dataUrl);
  };

  const handleFocusAsk = () => {
    askInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    askInputRef.current?.focus();
  };

  const thenNowFlipCard =
    activeSentence && (activeSentence.then_text || activeSentence.now_text) ? (
      <div
        data-testid="then-now-flip-card"
        className="card-3d rounded-3xl p-4 sm:p-5 flex flex-col justify-between"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-bold text-[#9A3412]">{copy.thenVsNow}</p>
            <h3 className="font-wordmark text-lg text-[#1A1412]">
              {showThen ? copy.thenLabel : copy.nowLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowThen((v) => !v)}
            className="btn-3d-cream min-h-[40px] px-3 py-1.5 rounded-xl text-[#9A3412] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            <span>{showThen ? copy.flipToNow : copy.flipToThen}</span>
          </button>
        </div>

        <div className="perspective-1000">
          <div
            onClick={() => setShowThen((v) => !v)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setShowThen((v) => !v);
              }
            }}
            aria-label={showThen ? copy.flipToNow : copy.flipToThen}
            className={`relative min-h-[152px] transition-transform duration-500 preserve-3d cursor-pointer ${
              showThen ? '' : 'rotate-y-180'
            }`}
          >
            {/* Front Face: Heritage "THEN" Paper Card using .font-then */}
            <div className="puneri-paper-then backface-hidden rounded-2xl p-4 flex flex-col justify-between min-h-[152px]">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                  <span className="font-bold text-[#9A3412]">{copy.thenLabel}</span>
                  <span className="font-wordmark text-xs text-[#574C46]">
                    {getStationDisplayName(currentStation, language)}
                  </span>
                </div>
                <p className="font-then text-[15px] leading-relaxed text-[#1A1412]">
                  {activeSentence.then_text}
                </p>
              </div>

              {activeSourceUrl && (
                <div className="mt-3 pt-2 border-t border-[#E5CFAF] flex items-center justify-between gap-2">
                  <a
                    href={activeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A3412] hover:underline"
                  >
                    <span>
                      {copy.sourcePrefix}: {activeSentence.source_title}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              )}
            </div>

            {/* Back Face: Modern "NOW" Card */}
            <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-gradient-to-br from-[#231914] to-[#120D0A] text-white border border-[#FF6B00]/40 p-4 flex flex-col justify-between min-h-[152px]">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                  <span className="font-bold text-[#FF8C24]">{copy.nowLabel}</span>
                  <span className="font-wordmark text-xs text-[#FDBA74]">
                    {getStationDisplayName(nextStation ?? currentStation, language)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-white/95">
                  {activeSentence.now_text}
                </p>
              </div>

              {activeSourceUrl && (
                <div className="mt-3 pt-2 border-t border-white/15 flex items-center justify-between gap-2">
                  <a
                    href={activeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#FDBA74] hover:underline"
                  >
                    <span>
                      {copy.sourcePrefix}: {activeSentence.source_title}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <section aria-label="In-Train Live Tour Mode" className="space-y-4">
      {/* 1. Slim Route Bead-Track Ribbon (auto-scrolled to active station, zero page overflow) */}
      <RouteBeadTrack
        line={line}
        stations={allLineStations}
        currentStationId={currentStation.station_id}
        destinationStationId={destinationStationId}
        activePassThroughId={activePassThroughStation?.station_id ?? null}
        progressRatio={progressRatio}
        language={language}
        copy={copy}
        onSelectStation={onSelectStation}
        onTriggerPassThrough={onTriggerPassThrough}
      />

      {/* Pass-Through Closed Station Shimmer Alert (shown automatically when passing closed stops) */}
      {activePassThroughStation && (
        <div
          role="status"
          data-testid="pass-through-banner"
          className="card-3d-saffron relative overflow-hidden rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
        >
          <div
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-pass-shimmer"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#9A3412]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF6B00]" />
            <span>
              {copy.passingPrefix} {getStationDisplayName(activePassThroughStation, language)} (
              {copy.passingNoStop})
            </span>
          </div>
          <span className="relative z-10 text-xs font-medium text-[#574C46]">
            {activePassThroughStation.landmark_name}
          </span>
        </div>
      )}

      {/* 2. Main Desktop Split / Calm Mobile Single-Column Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Primary Visual Column (7 cols desktop / full width mobile): Always-On Camera in Traditional Puneri Frame */}
        <div className="lg:col-span-7 space-y-4">
          <MetroWindowStrip
            line={line}
            nextStation={nextStation}
            activePassThroughStation={activePassThroughStation}
            etaSeconds={etaSeconds}
            distanceRemainingM={distanceRemainingM}
            progressRatio={progressRatio}
            isTunnelMode={isTunnelMode}
            modeDepth={modeDepth}
            activeSentence={activeSentence}
            closingLine={closingLine}
            isInClosingReserve={isInClosingReserve}
            captionLarge={captionLarge}
            fallbackTier={fallbackTier}
            language={language}
            copy={copy}
            autoStartCamera={autoStartCamera}
            onCameraSnap={handleCameraSnap}
            onFocusAsk={handleFocusAsk}
          />

          {/* 4. Mode-Specific Card Below Window: Tourist (Then vs Now Paper Flip + Heritage Passport) OR Commuter (Fastest Exit & Interchange) */}
          {modeDepth === 'tourist' ? (
            <div className="space-y-4">
              {thenNowFlipCard}

              {/* Pune Heritage Passport */}
              <div
                data-testid="heritage-passport-card"
                className="card-3d-saffron rounded-3xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
                    <Award className="w-4 h-4 text-[#FF6B00]" />
                    <span>{copy.heritagePassportTitle}</span>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#9A3412]">
                    {copy.discoveredCountPrefix} {discoveredLandmarkIds.length} / {landmarks.length}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-white/80 border border-[#F1DAC2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF6B00] to-[#E91E63] transition-all duration-500"
                    style={{
                      width: `${Math.round(
                        (discoveredLandmarkIds.length / Math.max(1, landmarks.length)) * 100
                      )}%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {landmarks.map((lm) => {
                    const discovered = discoveredLandmarkIds.includes(lm.id);
                    return (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => onOpenLandmark(lm.id)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                          discovered
                            ? 'bg-white border-[#FF6B00] text-[#9A3412] shadow-xs'
                            : 'bg-white/65 border-[#E7D4C0] text-[#574C46] hover:bg-white'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            discovered ? 'text-emerald-600' : 'text-[#C8B5A2]'
                          }`}
                        />
                        <span className="truncate max-w-[140px]">
                          {lm.name[language] || lm.name.en}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Commuter Mode: Fastest Exit & Interchange Guide + Collapsible History */
            <div className="space-y-4">
              <div
                data-testid="commuter-interchange-guide"
                className="card-3d-saffron rounded-3xl p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
                      <GitBranch className="w-4 h-4 text-[#FF6B00]" />
                      <span>{copy.commuterGuideTitle}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#574C46]">{copy.commuterGuideSubtitle}</p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1A1412]">
                    <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span className="font-mono-tabular text-[#9A3412]">
                      {segmentDurationSec} {copy.secUnit}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#F1E6DA] p-3.5 space-y-1">
                  <p className="text-xs font-bold text-[#9A3412]">{copy.commuterFastExit}</p>
                  <p className="font-wordmark text-base text-[#1A1412]">
                    {nextStation
                      ? getStationDisplayName(nextStation, language)
                      : getStationDisplayName(currentStation, language)}
                  </p>
                  <p className="text-xs font-medium text-[#574C46]">
                    {nextStation?.landmark_name || currentStation.landmark_name}
                  </p>
                  <p className="text-xs text-[#574C46] pt-1">
                    {nextIsInterchange || destinationStationId === 'PMR-L3-23'
                      ? copy.commuterInterchangeNote
                      : copy.commuterDirectCorridorNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#574C46]">
                  <span>
                    {copy.timetableSource}:{' '}
                    <strong className="text-[#1A1412]">
                      {durationSource === 'observed_outbound'
                        ? copy.observedOutbound
                        : copy.nominalTimetable}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCommuterHistoryExpanded((v) => !v)}
                    className="btn-3d-cream min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {commuterHistoryExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {commuterHistoryExpanded ? copy.hideHistory : copy.expandHistory}
                    </span>
                  </button>
                </div>
              </div>

              {commuterHistoryExpanded && thenNowFlipCard}
            </div>
          )}
        </div>

        {/* Secondary Column (5 cols desktop / calm stack mobile): 3. Active Narration / Audio & Source Chips + Ask + Receipts */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active Narration, Audio Pacing & Verified Source Chips Card */}
          <div className="card-3d rounded-3xl p-4 sm:p-5 space-y-4">
            {/* Next Stop Header + Circular SVG Countdown Ring */}
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#F1E6DA]">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#9A3412]">{copy.nextStop}</p>
                <h2 className="mt-0.5 font-wordmark text-xl sm:text-2xl text-[#1A1412] truncate">
                  {nextStation
                    ? getStationDisplayName(nextStation, language)
                    : copy.terminusReached}
                </h2>
                <p className="mt-0.5 text-xs text-[#574C46] truncate">
                  <span className="font-mono-tabular font-bold text-[#1A1412]">
                    {formatDistanceLabel(distanceRemainingM, language)}
                  </span>{' '}
                  {copy.remainingLabel}
                  <span className="mx-1.5 text-[#D8C7B7]" aria-hidden="true">
                    ·
                  </span>
                  {nextStation?.landmark_name || currentStation.landmark_name}
                </p>
              </div>

              {/* Balanced 76x76 SVG Countdown Ring */}
              <div
                className="relative w-[76px] h-[76px] shrink-0 flex items-center justify-center"
                aria-label={`${etaSeconds} ${copy.secUnit}`}
              >
                <svg className="w-[76px] h-[76px] -rotate-90" viewBox="0 0 76 76">
                  <circle
                    cx="38"
                    cy="38"
                    r={radius}
                    fill="none"
                    stroke="#F1E6DA"
                    strokeWidth="5.5"
                  />
                  <circle
                    cx="38"
                    cy="38"
                    r={radius}
                    fill="none"
                    stroke={isInClosingReserve ? '#E85D04' : line.color}
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-700 ease-linear"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center px-1 text-center">
                  <span
                    className={`font-mono-tabular text-base font-bold leading-none ${
                      isInClosingReserve ? 'text-[#E85D04]' : 'text-[#1A1412]'
                    }`}
                  >
                    {etaSeconds}
                  </span>
                  <span className="text-[10px] font-semibold text-[#574C46] leading-tight mt-0.5">
                    {copy.secUnit}
                  </span>
                </div>
              </div>
            </div>

            {/* Waveform + Pacing Telemetry */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <BhagwaWaveform
                  active={isPlaying && !isMuted && fallbackTier === 'live_gemini'}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#9A3412]">
                    {copy.sentenceProgress}{' '}
                    <span className="font-mono-tabular">
                      {Math.min(activeSentenceIndex + 1, Math.max(1, sentences.length))}
                    </span>{' '}
                    {copy.ofWord}{' '}
                    <span className="font-mono-tabular">{Math.max(1, sentences.length)}</span>
                    <span className="mx-1.5 text-[#D8C7B7]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono-tabular">{wordBudget}</span> {copy.wordsUnit}
                  </p>
                  <p className="text-xs text-[#574C46] truncate">
                    {fallbackTier === 'cached_pack'
                      ? `${copy.offlineTextOnly} · ${offlineCountdownSec}${copy.secUnit}`
                      : audioProvider}
                  </p>
                </div>
              </div>
            </div>

            {/* Clean Single-Row Audio & Caption Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? copy.pause : copy.play}
                className="btn-3d-bhagwa min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? copy.pause : copy.play}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? copy.unmute : copy.mute}
                className="btn-3d-cream min-h-[42px] px-3 py-2 rounded-xl text-[#1A1412] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isMuted ? copy.unmute : copy.mute}</span>
              </button>

              <button
                type="button"
                onClick={onNextSentence}
                className="btn-3d-cream min-h-[42px] px-3 py-2 rounded-xl text-[#1A1412] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>{copy.skipSentence}</span>
              </button>

              <button
                type="button"
                onClick={onToggleCaptionSize}
                aria-pressed={captionLarge}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  captionLarge ? 'btn-3d-dark' : 'btn-3d-cream text-[#1A1412]'
                }`}
              >
                <TypeIcon className="w-3.5 h-3.5" />
                <span>{captionLarge ? copy.captionSizeXL : copy.captionSizeNormal}</span>
              </button>
            </div>

            {/* Verified Source Chips */}
            {sentences.length > 0 && (
              <div className="pt-2 border-t border-[#F1E6DA] space-y-1.5">
                <p className="text-xs font-bold text-[#574C46] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{copy.clickableReceipts}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sentences.map((s, idx) => {
                    const safe = sanitizeExternalUrl(s.source_url);
                    if (!safe) return null;
                    return (
                      <a
                        key={`${s.fact_id}-${idx}`}
                        href={safe}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF4EB] hover:bg-[#FFE6CE] border border-[#F1DAC2] text-xs font-semibold text-[#9A3412] transition-colors"
                      >
                        <span className="truncate max-w-[200px]">{s.source_title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Receipts Comparison CTA */}
            <button
              type="button"
              onClick={() =>
                onOpenReceipts(customQuery.trim() || copy.receiptsPresets[0])
              }
              className="btn-3d-cream w-full min-h-[44px] px-4 py-2 rounded-xl text-[#9A3412] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span>{copy.receiptsBtn}</span>
            </button>
          </div>

          {/* Grounded Window Q&A Card ("Ask about what you see") */}
          <div className="card-3d rounded-3xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-wordmark text-base sm:text-lg text-[#1A1412]">
                {copy.askWhatYouSeeTitle}
              </h3>
              <span className="text-xs font-semibold text-[#9A3412]">
                {copy.searchMapsGrounded}
              </span>
            </div>

            {snapPreview && (
              <div className="relative rounded-xl overflow-hidden border border-[#F1E6DA] h-28">
                <img
                  src={snapPreview}
                  alt="Captured Pune Metro window snapshot"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSnapPreview(null)}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/75 text-white text-xs font-semibold cursor-pointer"
                >
                  {copy.clearPhoto}
                </button>
              </div>
            )}

            <form onSubmit={handleQuerySubmit} className="space-y-2">
              <label className="sr-only" htmlFor="in-train-query-input">
                {copy.askWhatYouSeeTitle}
              </label>
              <div className="flex gap-2">
                <input
                  ref={askInputRef}
                  id="in-train-query-input"
                  type="text"
                  value={customQuery}
                  onChange={(e) => {
                    setCustomQuery(e.target.value);
                    if (queryError) setQueryError(null);
                  }}
                  placeholder={copy.askPlaceholder}
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#E6D5C3] text-sm text-[#1A1412] placeholder:text-[#8E7F74] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
                <button
                  type="submit"
                  disabled={queryLoading}
                  aria-label={copy.askBtn}
                  className="btn-3d-bhagwa min-h-[44px] px-4 rounded-xl disabled:opacity-60 font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{copy.askShortBtn}</span>
                </button>
              </div>
              {queryError && (
                <p className="text-xs font-semibold text-[#9A3412]" role="alert">
                  {queryError}
                </p>
              )}
            </form>

            {queryLoading && (
              <div className="p-3 rounded-xl bg-[#FFF4EB] text-xs font-semibold text-[#9A3412]">
                {copy.groundingLoading}
              </div>
            )}

            {queryResult && !queryLoading && (
              <div className="p-3.5 rounded-2xl bg-[#FFF9F2] border border-[#F1E6DA] space-y-2">
                <p className="text-sm leading-relaxed text-[#1A1412]">{queryResult.answer}</p>
                {queryResult.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {queryResult.sources.map((src, i) => {
                      const safe = sanitizeExternalUrl(src.url);
                      if (!safe) return null;
                      return (
                        <a
                          key={src.url + i}
                          href={safe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E7D7C7] text-xs font-semibold text-[#9A3412] hover:bg-[#FFF4EB]"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
