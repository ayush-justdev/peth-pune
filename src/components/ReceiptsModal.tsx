import React, { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, Scale, ShieldCheck, X } from 'lucide-react';
import type { LanguageCode, ReceiptsResponse } from '../types/peth';
import type { UiStrings } from '../utils/i18n';
import { sanitizeExternalUrl } from '../utils/transit';

interface ReceiptsModalProps {
  open: boolean;
  initialQuery: string;
  stationId: string;
  lat: number;
  lng: number;
  language: LanguageCode;
  copy: UiStrings;
  onClose: () => void;
}

export function ReceiptsModal({
  open,
  initialQuery,
  stationId,
  lat,
  lng,
  language,
  copy,
  onClose,
}: ReceiptsModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ReceiptsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runComparison = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setError(copy.askEmptyError);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, language, stationId, lat, lng }),
      });
      if (!res.ok) throw new Error(copy.networkDropped);
      const json = (await res.json()) as ReceiptsResponse;
      setData(json);
    } catch (err) {
      setError((err as Error).message || copy.networkDropped);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      const q = initialQuery || copy.receiptsPresets[0];
      setQuery(q);
      void runComparison(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery, language]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.receiptsTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
    >
      <div className="glass-3d-modal rounded-3xl max-w-4xl w-full max-h-[88vh] overflow-y-auto">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-b border-[#F1E6DA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFF4EB] border border-[#F2D5B8] text-[#FF6B00] flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1A1412] truncate">
                {copy.receiptsTitle}
              </h2>
              <p className="text-xs text-[#574C46]">{copy.receiptsSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Receipts comparison"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#FFF4EB] text-[#574C46] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Query Bar + Localized Presets */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runComparison(query);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.receiptsPlaceholder}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#E6D5C3] text-sm text-[#1A1412] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-3d-bhagwa min-h-[44px] px-5 py-2 rounded-xl disabled:opacity-60 text-sm font-bold cursor-pointer shrink-0"
            >
              {loading ? copy.comparing : copy.compareLive}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {copy.receiptsPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setQuery(preset);
                  void runComparison(preset);
                }}
                className="text-left px-3 py-1.5 rounded-xl bg-white border border-[#F1E6DA] hover:bg-[#FFF4EB] text-xs font-medium text-[#574C46] hover:text-[#9A3412] cursor-pointer transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          {error && (
            <p className="text-sm text-[#9A3412] font-semibold" role="alert">
              {error}
            </p>
          )}

          {/* Split Reveal Comparison */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-56 rounded-2xl bg-white border border-[#F1E6DA] animate-pulse p-5" />
              <div className="h-56 rounded-2xl bg-white border border-[#F1E6DA] animate-pulse p-5" />
            </div>
          ) : (
            data && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* LEFT: Grounded ✓ */}
                <div className="card-3d rounded-2xl border-2 border-emerald-600/40 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        {copy.groundedTitle}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#574C46]">
                        {data.grounded.latencyMs} ms
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#1A1412] whitespace-pre-line">
                      {data.grounded.answer}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F1E6DA] space-y-2">
                    <p className="text-xs font-bold text-[#574C46]">
                      {copy.clickableReceipts} ({data.grounded.sources.length})
                    </p>
                    {data.grounded.sources.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {data.grounded.sources.map((s, idx) => {
                          const safe = sanitizeExternalUrl(s.url);
                          if (!safe) return null;
                          return (
                            <a
                              key={s.url + idx}
                              href={safe}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF4EB] hover:bg-[#FFE8D4] text-xs font-semibold text-[#9A3412]"
                            >
                              <span>{s.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#574C46]">{copy.verifiedLocalPack}</p>
                    )}
                  </div>
                </div>

                {/* RIGHT: Ungrounded ⚠ */}
                <div className="card-3d-saffron rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#9A3412]">
                        <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                        {copy.ungroundedTitle}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#574C46]">
                        {data.ungrounded.latencyMs} ms
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#574C46] whitespace-pre-line">
                      {data.ungrounded.answer}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E6D5C3] text-xs font-medium text-[#9A3412]">
                    {copy.ungroundedWarning}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
