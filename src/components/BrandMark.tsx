import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Disc3, Download, Music2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const BrandMark: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect width="64" height="64" rx="16" fill="#09090D" />
    <defs>
      <linearGradient id="xedoLogoGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="var(--xedo-accent, #1D4ED8)" />
        <stop offset="100%" stopColor="var(--xedo-accent-fg, #60A5FA)" />
      </linearGradient>
    </defs>
    <rect x="14" y="27" width="4" height="10" rx="2" fill="url(#xedoLogoGrad)" />
    <rect x="21" y="21" width="4" height="22" rx="2" fill="url(#xedoLogoGrad)" />
    <rect x="28" y="14" width="4" height="36" rx="2" fill="url(#xedoLogoGrad)" />
    <rect x="35" y="18" width="4" height="28" rx="2" fill="url(#xedoLogoGrad)" />
    <rect x="42" y="24" width="4" height="16" rx="2" fill="url(#xedoLogoGrad)" />
    <rect x="49" y="29" width="3" height="6" rx="1.5" fill="url(#xedoLogoGrad)" />
  </svg>
);

export const ArtCover: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  variant?: 'music' | 'album';
}> = ({ src, alt, className = 'w-12 h-12 rounded-xl', variant = 'music' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-gradient-to-br from-[#1E293B] via-[#131926] to-[#0B0F1A] text-[var(--xedo-accent-fg)] shrink-0 overflow-hidden border border-black/5 dark:border-white/10`}
        aria-label={alt}
      >
        {variant === 'album' ? <Disc3 className="w-1/2 h-1/2 opacity-75" /> : <Music2 className="w-1/2 h-1/2 opacity-75" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover shrink-0 bg-[#191922]`}
    />
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (Capacitor.isNativePlatform() || isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 min-h-[44px] bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] text-[var(--xedo-cta-text)] ${
          compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Install XE DO</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/10 dark:border-white/15 px-3.5 py-2 text-xs font-medium text-[#0F0F16] dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Download className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#191922] p-6 border border-black/10 dark:border-white/10 shadow-2xl">
              <h3 className="text-lg font-semibold text-[#0F0F16] dark:text-white">Install XE DO on iPhone / iPad</h3>
              <ol className="mt-3 space-y-1.5 text-sm text-[#52525E] dark:text-[#A1A1AA] leading-relaxed list-decimal list-inside">
                <li>Open XE DO in <strong>Safari</strong>.</li>
                <li>Tap the <strong>Share</strong> button.</li>
                <li>Select <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong>.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)] text-sm font-medium hover:bg-[var(--xedo-accent-hover)] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
