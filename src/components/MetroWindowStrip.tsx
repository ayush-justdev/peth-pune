import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  ShieldCheck,
  TrainFront,
  Video,
} from 'lucide-react';
import type {
  FallbackTier,
  LanguageCode,
  LineDefinition,
  ModeDepth,
  NarrationSentence,
  StationRecord,
} from '../types/peth';
import {
  formatDistanceLabel,
  getLineDisplayName,
  getStationDisplayName,
  type UiStrings,
} from '../utils/i18n';
import { sanitizeExternalUrl } from '../utils/transit';

interface MetroWindowStripProps {
  line: LineDefinition;
  nextStation: StationRecord | null;
  activePassThroughStation: StationRecord | null;
  etaSeconds: number;
  distanceRemainingM: number;
  progressRatio: number;
  isTunnelMode: boolean;
  modeDepth: ModeDepth;
  activeSentence: NarrationSentence | null;
  closingLine: string;
  isInClosingReserve: boolean;
  captionLarge: boolean;
  fallbackTier: FallbackTier;
  language: LanguageCode;
  copy: UiStrings;
  autoStartCamera: boolean;
  onCameraSnap: (imageBase64: string) => void;
  onFocusAsk: () => void;
}

export function MetroWindowStrip({
  line,
  nextStation,
  activePassThroughStation,
  etaSeconds,
  distanceRemainingM,
  progressRatio,
  isTunnelMode,
  modeDepth,
  activeSentence,
  closingLine,
  isInClosingReserve,
  captionLarge,
  fallbackTier,
  language,
  copy,
  autoStartCamera,
  onCameraSnap,
  onFocusAsk,
}: MetroWindowStripProps) {
  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'fallback'>('idle');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startLiveCamera = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraState('fallback');
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState('active');
      window.setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => {});
        }
      }, 40);
    } catch {
      // Graceful fallback to ambient Pune window view (never show a black error box)
      setCameraState('fallback');
    }
  }, [stopCamera]);

  // Automatically start always-on rear camera as soon as the opening intro completes
  useEffect(() => {
    if (!autoStartCamera || isTunnelMode) {
      stopCamera();
      if (isTunnelMode) setCameraState('idle');
      return;
    }
    void startLiveCamera();
    return () => {
      stopCamera();
    };
  }, [autoStartCamera, isTunnelMode, startLiveCamera, stopCamera]);

  // Re-attach video stream if DOM mounts after stream acquisition
  useEffect(() => {
    if (cameraState === 'active' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [cameraState]);

  const handleAskSnapClick = () => {
    if (cameraState === 'active' && videoRef.current && videoRef.current.readyState >= 2) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(720, video.videoWidth || 640);
      canvas.height = Math.round(
        canvas.width * ((video.videoHeight || 480) / (video.videoWidth || 640))
      );
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        onCameraSnap(dataUrl);
        return;
      }
    }
    onFocusAsk();
  };

  const captionText = isInClosingReserve
    ? closingLine
    : activeSentence?.text || closingLine;

  const safeSourceUrl = sanitizeExternalUrl(activeSentence?.source_url);
  const nextStopName = nextStation
    ? getStationDisplayName(nextStation, language)
    : copy.terminusReached;
  const pct = Math.min(100, Math.max(4, Math.round(progressRatio * 100)));
  const isPullingIn = etaSeconds <= 10;

  return (
    <div
      data-testid="metro-window-strip"
      data-camera-state={cameraState}
      className="puneri-frame-shell relative rounded-[26px] p-2 sm:p-2.5 overflow-hidden"
    >
      {/* Subtle Paithani Geometric Accent Trim (Top & Bottom) */}
      <div className="h-1 w-full paithani-top-border rounded-full mb-2 opacity-90" aria-hidden="true" />

      {/* Main Traditional Maharashtrian / Puneri Wada Arch Framed Viewport */}
      <div
        className={`relative rounded-[20px] overflow-hidden border-[2px] min-h-[300px] sm:min-h-[340px] flex flex-col justify-between shadow-inner ${
          isTunnelMode
            ? 'border-[#5C3A21] bg-[#120C09]'
            : 'border-[#E2A85C] bg-gradient-to-b from-[#FFE6CC] via-[#FFF6EC] to-[#F7D3B0]'
        }`}
      >
        {/* =================================================================
            BACKGROUND LAYER: ALWAYS-ON REAR CAMERA OR TUNNEL OR AMBIENT PUNE VIEW
           ================================================================= */}
        {isTunnelMode ? (
          <div className="absolute inset-0 overflow-hidden perspective-1000" aria-hidden="true">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, #261B15 0%, #140E0B 56%, #080504 100%)',
              }}
            />
            {[0, 0.6, 1.2].map((delay) => (
              <div
                key={delay}
                className="absolute inset-[14%] rounded-[44%] border-[3px] border-[#FF8C24]/30 animate-tunnel-ring"
                style={{ animationDelay: `${delay}s` }}
              />
            ))}
            <div className="absolute top-[38%] inset-x-0 h-3 overflow-hidden">
              <div className="w-28 h-2.5 rounded-full bg-[#FF8C24] shadow-[0_0_20px_#FF6B00] animate-tunnel-light" />
            </div>
            <div className="absolute top-[52%] inset-x-0 h-2.5 overflow-hidden">
              <div
                className="w-24 h-2 rounded-full bg-[#F59E0B] shadow-[0_0_16px_#F59E0B] animate-tunnel-light"
                style={{ animationDelay: '0.75s' }}
              />
            </div>
          </div>
        ) : cameraState === 'active' ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            data-testid="live-camera-video"
            className="absolute inset-0 w-full h-full object-cover z-0"
          />
        ) : (
          /* Ambient Animated Pune Panorama Fallback (never a broken black error box) */
          <svg
            viewBox="0 0 640 300"
            className="absolute inset-0 w-full h-full z-0"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="winSunPuneri" cx="76%" cy="30%" r="54%">
                <stop offset="0%" stopColor="#FF7A1A" stopOpacity="0.48" />
                <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#FFF7ED" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="640" height="300" fill="url(#winSunPuneri)" />
            {/* Distant Sahyadri Tekdis */}
            <path
              d="M0 194 L85 152 L175 166 L268 136 L355 158 L460 128 L558 152 L640 140 V300 H0 Z"
              fill="#E39762"
              opacity="0.46"
            />
            {/* Pune University / Shaniwar Wada Heritage Skyline Silhouette */}
            <path
              d="M0 232 H72 V186 H102 V168 L112 142 L122 168 V186 H156 V232 H238 V182 H276 V232 H354 V190 H414 V232 H486 V174 H514 V156 H542 V174 H578 V232 H640 V300 H0 Z"
              fill="#6B3418"
              opacity="0.36"
            />
          </svg>
        )}

        {/* =================================================================
            DOCKED TOP ARRIVING STATUS SLIDEBAR (3D Frosted Glass, Unobstructed)
           ================================================================= */}
        <div className="relative z-20 w-full">
          <div
            data-testid="arriving-slidebar"
            className={`slidebar-glass px-3.5 py-2.5 text-white transition-all ${
              isPullingIn
                ? 'animate-pulling-pulse bg-gradient-to-r from-[#143326]/90 via-[#1E1612]/90 to-[#3D1D0D]/90'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
              <div className="flex items-center gap-1.5 min-w-0 font-semibold">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isPullingIn ? 'bg-emerald-400 animate-ping' : 'bg-[#FF6B00]'
                  }`}
                  aria-hidden="true"
                />
                {isPullingIn ? (
                  <span className="text-emerald-300 font-bold truncate">
                    {copy.pullingIntoPlatform}
                  </span>
                ) : (
                  <span className="truncate text-white">
                    {copy.arrivingPrefix}:{' '}
                    <strong className="text-[#FDBA74]">{nextStopName}</strong>
                    <span className="mx-1.5 text-white/40" aria-hidden="true">
                      •
                    </span>
                    <span className="font-mono-tabular text-white">
                      {language === 'en' ? `${etaSeconds}s` : `${etaSeconds} ${copy.secUnit}`}
                    </span>
                    <span className="mx-1.5 text-white/40" aria-hidden="true">
                      •
                    </span>
                    <span className="font-mono-tabular text-white/85">
                      {formatDistanceLabel(distanceRemainingM, language)}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isTunnelMode ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#FF6B00]/25 border border-[#FF6B00]/50 text-[11px] font-semibold text-[#FDBA74]">
                    {copy.tunnelModeLabel}
                  </span>
                ) : cameraState === 'active' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200">
                    <Video className="w-3 h-3" />
                    {copy.cameraLiveBadge}
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-medium text-white/90">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: line.color }}
                    />
                    {getLineDisplayName(line, language)}
                  </span>
                )}

                {fallbackTier === 'cached_pack' && (
                  <span className="px-2 py-0.5 rounded-md bg-[#C2410C] text-[11px] font-bold text-white">
                    {copy.offlineTextOnly}
                  </span>
                )}
              </div>
            </div>

            {/* Animated Horizontal Progress Track + Sliding Mini 3D Metro Icon */}
            <div className="relative mt-2.5 h-3 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden shadow-inner">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-linear"
                  style={{
                    width: `${pct}%`,
                    background: isPullingIn
                      ? 'linear-gradient(90deg, #FF6B00 0%, #10B981 100%)'
                      : `linear-gradient(90deg, #FF6B00 0%, ${line.color} 100%)`,
                  }}
                />
              </div>
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-700 ease-linear"
                style={{ left: `${Math.min(96, Math.max(4, pct))}%` }}
                aria-hidden="true"
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white border border-white/70 shadow-[0_2px_8px_rgba(255,107,0,0.7)]"
                  style={{
                    background: isPullingIn
                      ? 'linear-gradient(135deg, #10B981, #059669)'
                      : 'linear-gradient(135deg, #FF7A1A, #E85D04)',
                  }}
                >
                  <TrainFront className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =================================================================
            FRAMED GLASS AREA WITH SYMMETRICAL PUNERI WADA CUSPED ARCH CORNERS
           ================================================================= */}
        <div className="relative z-10 flex-1 flex flex-col justify-between">
          {/* Symmetrical Carved Puneri Wada Cusped Arch Corner Spandrels framing the glass cleanly below the slidebar */}
          <svg
            viewBox="0 0 640 76"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 w-full h-12 sm:h-14 z-10 opacity-90"
          >
            {/* Left carved Wada corner spandrel */}
            <path
              d="M0 0 H86 C66 4, 52 12, 38 25 C25 37, 13 51, 0 70 Z"
              fill="#FFFDF9"
              fillOpacity="0.22"
            />
            <path
              d="M0 70 C13 51, 25 37, 38 25 C52 12, 66 4, 86 0"
              stroke="#FF6B00"
              strokeWidth="2.4"
              fill="none"
            />
            <path
              d="M0 57 C11 42, 22 30, 34 20 C46 10, 58 4, 74 0"
              stroke="#E8A317"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              fill="none"
            />
            {/* Right symmetrical Wada corner spandrel */}
            <path
              d="M640 0 H554 C574 4, 588 12, 602 25 C615 37, 627 51, 640 70 Z"
              fill="#FFFDF9"
              fillOpacity="0.22"
            />
            <path
              d="M640 70 C627 51, 615 37, 602 25 C588 12, 574 4, 554 0"
              stroke="#FF6B00"
              strokeWidth="2.4"
              fill="none"
            />
            <path
              d="M640 57 C629 42, 618 30, 606 20 C594 10, 582 4, 566 0"
              stroke="#E8A317"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              fill="none"
            />
          </svg>

          {/* Bottom Subtle Corner Paithani Diamonds */}
          <svg
            viewBox="0 0 640 24"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-4 z-10 opacity-75"
          >
            <path d="M0 24 L26 24 L0 4 Z" fill="#FF6B00" fillOpacity="0.55" />
            <path d="M640 24 L614 24 L640 4 Z" fill="#FF6B00" fillOpacity="0.55" />
          </svg>

          {/* Pass-Through Closed-Station Pill + Tiny Non-Intrusive Enable Camera Pill (if fallback) */}
          <div className="relative z-20 px-4 pt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              {activePassThroughStation && (
                <div
                  data-testid="slidebar-pass-through-pill"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#9A3412]/92 backdrop-blur-md border border-[#FDBA74]/50 text-white text-xs font-semibold shadow-md"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
                  <span>
                    {copy.passingPrefix}{' '}
                    {getStationDisplayName(activePassThroughStation, language)} —{' '}
                    {copy.passingCompactBadge}
                  </span>
                </div>
              )}
            </div>

            {!isTunnelMode && cameraState === 'fallback' && (
              <button
                type="button"
                onClick={() => void startLiveCamera()}
                data-testid="enable-camera-pill"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1A1412]/72 hover:bg-[#1A1412]/88 backdrop-blur-md border border-white/25 text-[11px] font-semibold text-[#FFEDD5] shadow-sm cursor-pointer transition-colors"
              >
                <Camera className="w-3 h-3 text-[#FF8C24] shrink-0" />
                <span>{copy.enableCamera}</span>
              </button>
            )}
          </div>

          {/* =================================================================
              BOTTOM DAYLIGHT-SAFE CAPTION SCRIM + SINGLE NON-OVERLAPPING "ASK" SNAP BUTTON
             ================================================================= */}
          <div className="relative z-20 m-3 mt-auto space-y-2">
            {!isTunnelMode && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAskSnapClick}
                  data-testid="window-camera-snap-btn"
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    modeDepth === 'tourist'
                      ? 'btn-3d-bhagwa'
                      : 'bg-[#1A1412]/85 hover:bg-[#1A1412] text-[#FFEDD5] border border-white/20 backdrop-blur-md shadow-md'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span>{copy.askShortBtn}</span>
                </button>
              </div>
            )}

          {/* High-Contrast Daylight-Safe Caption Scrim */}
          <div className="rounded-2xl window-caption-scrim p-3.5 sm:p-4 text-white border border-white/14">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1 text-[11px] font-semibold text-[#FDBA74]">
              <span>
                {isInClosingReserve ? copy.arrivalOrientation : copy.liveWindowNarration}
              </span>
              {activeSentence?.verified && !isInClosingReserve && (
                <span className="inline-flex items-center gap-1 text-[#86EFAC]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {copy.verifiedFact}
                </span>
              )}
            </div>

            <p
              className={`leading-relaxed font-medium text-white tracking-[0.01em] ${
                captionLarge ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
              }`}
            >
              {captionText}
            </p>

            {!isInClosingReserve && safeSourceUrl && activeSentence && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <a
                  href={safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/14 hover:bg-white/22 text-xs font-medium text-[#FFEDD5] transition-colors"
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

      {/* Bottom Paithani Geometric Accent Trim */}
      <div className="h-1 w-full paithani-top-border rounded-full mt-2 opacity-90" aria-hidden="true" />
    </div>
  );
}
