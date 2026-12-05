import React, { useEffect, useState } from 'react';
import { ExternalLink, Landmark, Play, ShieldCheck, X } from 'lucide-react';
import type { LandmarkItem, LanguageCode } from '../types/peth';
import type { UiStrings } from '../utils/i18n';
import { sanitizeExternalUrl } from '../utils/transit';
import { PethBrandMark, PmcLogo, PuneMetroLogo } from './PuneriMotifs';

interface LandmarksAboutModalProps {
  open: boolean;
  landmarks: LandmarkItem[];
  language: LanguageCode;
  copy: UiStrings;
  initialLandmarkId?: string | null;
  onClose: () => void;
  onReplayIntro: () => void;
  onMarkDiscovered?: (landmarkId: string) => void;
}

export function LandmarksAboutModal({
  open,
  landmarks,
  language,
  copy,
  initialLandmarkId,
  onClose,
  onReplayIntro,
  onMarkDiscovered,
}: LandmarksAboutModalProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialLandmarkId || landmarks[0]?.id || 'shaniwar-wada'
  );

  useEffect(() => {
    if (initialLandmarkId) {
      setSelectedId(initialLandmarkId);
    }
  }, [initialLandmarkId]);

  useEffect(() => {
    if (open && selectedId && onMarkDiscovered) {
      onMarkDiscovered(selectedId);
    }
  }, [open, selectedId, onMarkDiscovered]);

  if (!open) return null;

  const active = landmarks.find((l) => l.id === selectedId) ?? landmarks[0];
  const safeUrl = sanitizeExternalUrl(active?.source_url);
  const thenLocalized =
    active?.then_vs_now.then_localized?.[language] || active?.then_vs_now.then || '';
  const nowLocalized =
    active?.then_vs_now.now_localized?.[language] || active?.then_vs_now.now || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.landmarksModalTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
    >
      <div className="glass-3d-modal rounded-3xl max-w-3xl w-full max-h-[88vh] overflow-y-auto">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-b border-[#F1E6DA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PethBrandMark className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1A1412] truncate">
                {copy.landmarksModalTitle}
              </h2>
              <p className="text-xs text-[#574C46]">{copy.landmarksModalSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Landmarks modal"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#FFF4EB] text-[#574C46] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* 5 Tappable Landmark Selector Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={copy.landmarksAbout}>
            {landmarks.map((lm) => {
              const isSelected = lm.id === active?.id;
              return (
                <button
                  key={lm.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(lm.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'btn-3d-bhagwa'
                      : 'btn-3d-cream text-[#1A1412]'
                  }`}
                >
                  {lm.name[language] || lm.name.en}
                </button>
              );
            })}
          </div>

          {/* Active Landmark Detail 3D Card */}
          {active && (
            <div className="card-3d rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#574C46]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#9A3412]">
                  <Landmark className="w-4 h-4" />
                  {active.era} · {active.layer}
                </span>
                <span>
                  {copy.nearestMetroLabel}: <strong>{active.nearest_station}</strong>
                </span>
              </div>

              <h3 className="font-wordmark text-xl sm:text-2xl text-[#1A1412]">
                {active.name[language] || active.name.en}
              </h3>

              <p className="text-sm leading-relaxed text-[#1A1412]">
                {active.summary[language] || active.summary.en}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="puneri-paper-then rounded-xl p-3.5">
                  <p className="text-xs font-bold text-[#9A3412] mb-1">{copy.thenLabel}</p>
                  <p className="font-then text-sm leading-relaxed text-[#1A1412]">
                    {thenLocalized}
                  </p>
                </div>
                <div className="rounded-xl bg-[#1A1412] text-white border border-[#33251E] p-3.5">
                  <p className="text-xs font-bold text-[#FDBA74] mb-1">{copy.nowLabel}</p>
                  <p className="text-xs leading-relaxed text-white/90">{nowLocalized}</p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  {copy.verifiedReference}
                </span>

                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-cream min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold text-[#9A3412] inline-flex items-center gap-1.5"
                  >
                    <span>{active.source_title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* About PETH + Pune Metro & PMC Emblem Attribution */}
          <div className="card-3d-saffron rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-wordmark text-base text-[#1A1412]">
                  {copy.wordmark} — {copy.tagline}
                </span>
                <div className="flex items-center gap-2">
                  <PuneMetroLogo className="w-5 h-5" labelText={copy.puneMetroLabel} />
                  <PmcLogo className="w-5 h-5" labelText={copy.pmcLabel} />
                </div>
              </div>
              <p className="text-xs text-[#574C46] leading-relaxed">{copy.attribution}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayIntro();
              }}
              className="btn-3d-bhagwa min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{copy.replayMetroIntro}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
