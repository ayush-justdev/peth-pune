import React, { useState } from 'react';

/**
 * Custom Puneri Wada Bhagwa Arch brand mark for PETH.
 */
export function PethBrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="bhagwaGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B00" />
          <stop offset="100%" stopColor="#E85D04" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#bhagwaGrad)" />
      {/* Cusped Puneri Wada arch framing a stylized metro window + horizon */}
      <path
        d="M9 30V18.5C9 15.2 12 13.5 14.2 12.2C16.5 10.9 18.2 9.4 20 7.5C21.8 9.4 23.5 10.9 25.8 12.2C28 13.5 31 15.2 31 18.5V30"
        stroke="#FFFDF9"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="18.5" r="3.4" fill="#FFF4EB" />
      <path d="M12.5 27.5H27.5" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M15.5 24H24.5" stroke="#FFD7B5" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

interface EmblemProps {
  className?: string;
  showLabel?: boolean;
  labelText?: string;
  /** Optional PNG override path (e.g. '/logos/pune-metro.png'); seamlessly falls back to inline SVG on error. */
  overrideSrc?: string;
}

/**
 * Clean, sharp Pune Metro emblem (inline SVG with optional /logos/pune-metro.png override + onError fallback).
 */
export function PuneMetroLogo({
  className = 'h-6 w-6',
  showLabel = false,
  labelText = 'Pune Metro',
  overrideSrc,
}: EmblemProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      {overrideSrc && !imgFailed ? (
        <img
          src={overrideSrc}
          alt={labelText}
          onError={() => setImgFailed(true)}
          className={`${className} object-contain shrink-0`}
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          fill="none"
          role="img"
          aria-label={labelText}
          className={`${className} object-contain shrink-0`}
        >
          <rect width="36" height="36" rx="9" fill="#FFFDF9" stroke="#E8D6C3" strokeWidth="1.4" />
          {/* Three-line Pune Metro convergence motif (Purple, Aqua, Pink) */}
          <path d="M7 24.5C11 19 15 16 18 16C21 16 25 19 29 24.5" stroke="#E91E63" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 20C11.5 14.5 15 12 18 12C21 12 24.5 14.5 29 20" stroke="#0096C7" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M9.5 13.5C12.8 10 15.6 8.5 18 8.5C20.4 8.5 23.2 10 26.5 13.5" stroke="#7B2CBF" strokeWidth="2.2" strokeLinecap="round" />
          {/* Stylized metro front nose */}
          <rect x="13.2" y="16.5" width="9.6" height="10.5" rx="3.2" fill="#FF6B00" />
          <rect x="15" y="18.3" width="6" height="4.2" rx="1.4" fill="#FFFDF9" />
          <circle cx="15.8" cy="24.6" r="1" fill="#FEF08A" />
          <circle cx="20.2" cy="24.6" r="1" fill="#FEF08A" />
          <path d="M11 29.5H25" stroke="#1A1412" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
      {showLabel && (
        <span className="text-[11px] font-bold tracking-tight text-[#1A1412] whitespace-nowrap">
          {labelText}
        </span>
      )}
    </span>
  );
}

/**
 * Clean, sharp Pune Mahanagarpalika (PMC) civic emblem (inline SVG with optional /logos/pmc.png override + onError fallback).
 */
export function PmcLogo({
  className = 'h-6 w-6',
  showLabel = false,
  labelText = 'PMC',
  overrideSrc,
}: EmblemProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      {overrideSrc && !imgFailed ? (
        <img
          src={overrideSrc}
          alt={labelText}
          onError={() => setImgFailed(true)}
          className={`${className} object-contain shrink-0`}
        />
      ) : (
        <svg
          viewBox="0 0 36 36"
          fill="none"
          role="img"
          aria-label={labelText}
          className={`${className} object-contain shrink-0`}
        >
          <circle cx="18" cy="18" r="16.5" fill="#FFFDF9" stroke="#C2410C" strokeWidth="1.5" />
          <circle cx="18" cy="18" r="13.2" fill="#FFF4EB" stroke="#E8A317" strokeWidth="1" strokeDasharray="2 1.5" />
          {/* Heritage Shaniwar Wada / Civic Gateway Arch */}
          <path
            d="M11 25V15.5H13.5V13.2H16V15.5H20V13.2H22.5V15.5H25V25H11Z"
            fill="#9A3412"
          />
          <path
            d="M15.2 25V19.6C15.2 17.8 18 16.8 18 16.8C18 16.8 20.8 17.8 20.8 19.6V25H15.2Z"
            fill="#FFFDF9"
          />
          {/* Rising Sun / Civic Crest */}
          <circle cx="18" cy="10.2" r="2.2" fill="#FF6B00" />
          <path d="M10.5 26.8H25.5" stroke="#E8A317" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}
      {showLabel && (
        <span className="text-[11px] font-bold tracking-tight text-[#1A1412] whitespace-nowrap">
          {labelText}
        </span>
      )}
    </span>
  );
}

/**
 * Delicate cusped Puneri Wada-arch SVG divider used between major heritage sections.
 */
export function WadaArchDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full flex items-center justify-center py-1 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 360 16" className="w-full max-w-md h-4 text-[#E6D3C0]" fill="none">
        <path
          d="M0 10H142C150 10 156 8 162 5.5C168 3 174 2 180 2C186 2 192 3 198 5.5C204 8 210 10 218 10H360"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="180" cy="7.5" r="2.2" fill="#FF6B00" />
      </svg>
    </div>
  );
}

/**
 * 7-bar animated Bhagwa audio waveform equalizer shown during active narration playback.
 */
export function BhagwaWaveform({ active }: { active: boolean }) {
  const delays = ['0s', '0.12s', '0.24s', '0.08s', '0.32s', '0.18s', '0.04s'];
  const heights = [12, 20, 26, 18, 24, 16, 12];
  return (
    <div className="flex items-end gap-1 h-7" aria-hidden="true">
      {delays.map((delay, idx) => (
        <span
          key={idx}
          style={{
            height: `${heights[idx]}px`,
            animationDelay: delay,
          }}
          className={`w-1 rounded-full transition-opacity ${
            active
              ? 'bg-gradient-to-t from-[#E85D04] to-[#FF9B42] animate-eq-bar opacity-100'
              : 'bg-[#F1E6DA] opacity-60 scale-y-50'
          }`}
        />
      ))}
    </div>
  );
}
