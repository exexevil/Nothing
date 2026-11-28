import React from 'react';
import { Check, Eye, Palette, RotateCcw, Sliders } from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { SEED_ARTWORK } from '../db/xedoDb';
import {
  PLAYER_THEMES,
  PlayerThemeBlueprint,
  THEME_ACCENT_SWATCHES,
  THEME_BACKGROUND_SWATCHES,
} from '../themes/playerThemes';
import {
  AnimationIntensity,
  ArtworkShape,
  ControlButtonStyle,
  VisualizerStyle,
} from '../types/media';

const ARTWORK_SHAPES: { id: ArtworkShape; label: string }[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Vinyl Disc' },
  { id: 'sharp', label: 'Sharp Square' },
  { id: 'floating', label: 'Floating Glass' },
];

const BUTTON_STYLES: { id: ControlButtonStyle; label: string }[] = [
  { id: 'glow', label: 'Glow' },
  { id: 'monochrome', label: 'Monochrome' },
  { id: 'glass', label: 'Glass' },
  { id: 'tech', label: 'Tech' },
];

const VISUALIZER_STYLES: { id: VisualizerStyle; label: string }[] = [
  { id: 'bars', label: 'Bars' },
  { id: 'waveform', label: 'Waveform' },
  { id: 'halo', label: 'Halo' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'off', label: 'Off' },
];

const ANIMATION_INTENSITIES: { id: AnimationIntensity; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'subtle', label: 'Subtle' },
  { id: 'minimal', label: 'Minimal' },
];

const MiniatureNowPlayingPreview: React.FC<{ theme: PlayerThemeBlueprint }> = ({ theme }) => {
  const { defaults, surfaces, accent, typography } = theme;
  const isAmoled = theme.id === 'amoled-black';
  const isCyber = theme.id === 'cyber-neon';

  const artRadiusClass =
    defaults.artworkShape === 'circle'
      ? 'rounded-full'
      : defaults.artworkShape === 'sharp'
        ? 'rounded-[3px]'
        : defaults.artworkShape === 'floating'
          ? 'rounded-xl ring-1 ring-white/25 shadow-lg'
          : 'rounded-xl';

  const playButtonStyle: React.CSSProperties =
    defaults.buttonStyle === 'monochrome'
      ? {
          backgroundColor: '#FFFFFF',
          color: '#000000',
          borderRadius: '9999px',
        }
      : defaults.buttonStyle === 'tech'
        ? {
            backgroundColor: 'rgba(0, 245, 212, 0.16)',
            color: accent.fgDark,
            border: `1px solid ${accent.fgDark}`,
            borderRadius: '8px',
            boxShadow: `0 0 12px ${accent.glow}`,
          }
        : defaults.buttonStyle === 'glass'
          ? {
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              color: '#FFFFFF',
              border: `1px solid ${surfaces.glassBorder}`,
              borderRadius: '9999px',
              backdropFilter: 'blur(8px)',
            }
          : {
              backgroundColor: accent.primary,
              color: accent.ctaText,
              borderRadius: '9999px',
              boxShadow: `0 0 16px ${accent.glow}`,
            };

  return (
    <div
      className={`relative h-44 w-full rounded-xl overflow-hidden border p-3 flex flex-col justify-between select-none ${
        isCyber ? 'xedo-cyber-grid' : ''
      }`}
      style={{
        backgroundColor: surfaces.appBg,
        backgroundImage: surfaces.nowPlayingGradient,
        borderColor: isAmoled ? 'rgba(255,255,255,0.16)' : surfaces.border,
      }}
    >
      {/* Mini Top Header */}
      <div className="flex items-center justify-between text-[9px] text-white/60">
        <span className="font-mono tracking-wide">{theme.number}</span>
        <span className="font-medium text-white/80 truncate max-w-[120px]">{theme.name}</span>
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: accent.fgDark }}
        />
      </div>

      {/* Mini Artwork + Visualizer */}
      <div className="flex items-center gap-3 my-auto py-1">
        <div className="relative shrink-0">
          {defaults.visualizerStyle === 'halo' && (
            <div
              className="absolute -inset-1.5 rounded-full border opacity-60"
              style={{ borderColor: accent.fgDark }}
            />
          )}
          <div
            className={`w-14 h-14 overflow-hidden border ${artRadiusClass}`}
            style={{
              borderColor:
                theme.id === 'rose-gold'
                  ? 'rgba(244, 198, 202, 0.55)'
                  : isCyber
                    ? accent.fgDark
                    : 'rgba(255,255,255,0.18)',
            }}
          >
            <img
              src={SEED_ARTWORK.nocturne}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <p
              className={`text-xs text-white truncate ${
                typography.displayFont === 'serif'
                  ? 'font-serif-editorial font-semibold'
                  : typography.displayFont === 'mono'
                    ? 'font-mono font-semibold'
                    : 'font-display font-semibold'
              }`}
            >
              Obsidian Nocturne
            </p>
            <p className="text-[10px] text-white/60 truncate">Klara Lindqvist</p>
          </div>

          {/* Mini Visualizer Representation */}
          {defaults.visualizerStyle === 'bars' && (
            <div className="flex items-end gap-[3px] h-5 pt-1" aria-hidden="true">
              {[0.42, 0.85, 0.62, 0.95, 0.5, 0.78, 0.38, 0.72, 0.9, 0.55, 0.68, 0.4].map(
                (v, idx) => (
                  <span
                    key={idx}
                    className="flex-1 rounded-t-sm"
                    style={{
                      height: `${Math.round(v * 100)}%`,
                      background:
                        isCyber && idx % 3 === 0 ? accent.secondary : accent.fgDark,
                    }}
                  />
                )
              )}
            </div>
          )}

          {defaults.visualizerStyle === 'waveform' && (
            <svg viewBox="0 0 120 20" className="w-full h-5" aria-hidden="true">
              <path
                d="M0 10 Q 10 2, 20 10 T 40 10 T 60 10 T 80 10 T 100 10 T 120 10"
                fill="none"
                stroke={accent.fgDark}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          )}

          {defaults.visualizerStyle === 'halo' && (
            <div className="flex items-center gap-1.5 h-5" aria-hidden="true">
              <span
                className="h-1 flex-1 rounded-full opacity-40"
                style={{ backgroundColor: accent.secondary }}
              />
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: accent.fgDark }}
              />
              <span
                className="h-1 flex-1 rounded-full opacity-40"
                style={{ backgroundColor: accent.secondary }}
              />
            </div>
          )}

          {defaults.visualizerStyle === 'pulse' && (
            <div className="flex items-center h-5" aria-hidden="true">
              <div
                className="h-[2px] w-full rounded-full opacity-80"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${accent.fgDark} 50%, transparent 100%)`,
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mini Progress & Transport */}
      <div className="space-y-2">
        <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full w-3/5 rounded-full"
            style={{ backgroundColor: accent.fgDark }}
          />
        </div>
        <div className="flex items-center justify-center gap-4">
          <span className="w-1.5 h-1.5 rounded-full bg-white/45" />
          <span className="w-3 h-3 rounded-sm bg-white/65" style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }} />
          <span
            className="w-7 h-7 flex items-center justify-center"
            style={playButtonStyle}
          >
            <span
              className="w-2.5 h-2.5 ml-0.5"
              style={{
                backgroundColor: 'currentColor',
                clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
              }}
            />
          </span>
          <span className="w-3 h-3 rounded-sm bg-white/65" style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-white/45" />
        </div>
      </div>
    </div>
  );
};

export const ThemeGallery: React.FC = () => {
  const {
    settings,
    resolvedTheme,
    applyTheme,
    startThemePreview,
    updateThemeCustomization,
    resetThemeCustomization,
    resetAllThemeDefaults,
  } = useXedo();

  const activeBlueprint = resolvedTheme.blueprint;
  const custom = settings.themeCustomization;

  return (
    <div className="space-y-6">
      {/* Theme Gallery Card */}
      <section className="xedo-themed-surface rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
              <h2 className="text-base font-semibold text-[#0F0F16] dark:text-white font-display">
                Theme Gallery
              </h2>
            </div>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
              Active: <span className="font-semibold text-[#0F0F16] dark:text-white">{activeBlueprint.name}</span>
              {resolvedTheme.hasCustomOverrides && ' · Customized'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => startThemePreview(activeBlueprint.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] hover:bg-black/8 dark:hover:bg-white/10 border border-black/8 dark:border-white/10 px-3.5 py-2 text-xs font-semibold text-[#0F0F16] dark:text-white min-h-[40px] whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5 text-[var(--xedo-accent-fg)]" />
            <span>Open Now Playing</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLAYER_THEMES.map((theme) => {
            const isSelected = settings.activeThemeId === theme.id;
            return (
              <div
                key={theme.id}
                className={`xedo-themed-surface rounded-2xl p-3.5 border transition-colors flex flex-col gap-3 ${
                  isSelected
                    ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)]'
                    : 'bg-[#F8F8FA] dark:bg-[#111118] border-black/8 dark:border-white/8'
                }`}
              >
                <MiniatureNowPlayingPreview theme={theme} />

                <div className="flex items-start justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#0F0F16] dark:text-white font-display truncate">
                        {theme.number}. {theme.name}
                      </h3>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--xedo-accent-fg)] whitespace-nowrap">
                          <Check className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5 line-clamp-1">
                      {theme.subtitle}
                    </p>
                  </div>

                  {/* 4-Color Palette Swatches */}
                  <div className="flex items-center gap-1 shrink-0 pt-0.5" aria-label={`${theme.name} color palette`}>
                    {theme.palette.map((hex, i) => (
                      <span
                        key={`${theme.id}-pal-${i}`}
                        className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => startThemePreview(theme.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-[#191922] hover:bg-black/5 dark:hover:bg-white/10 border border-black/10 dark:border-white/12 px-3 py-2 text-xs font-semibold text-[#0F0F16] dark:text-white min-h-[40px] whitespace-nowrap transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTheme(theme.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold min-h-[40px] whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                        : 'bg-black/8 dark:bg-white/10 hover:bg-[var(--xedo-accent)] hover:text-[var(--xedo-cta-text)] text-[#0F0F16] dark:text-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    <span>{isSelected ? 'Applied' : 'Apply Theme'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Customization Studio */}
      <section className="xedo-themed-surface rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
              <h2 className="text-base font-semibold text-[#0F0F16] dark:text-white font-display">
                Customize {activeBlueprint.name}
              </h2>
            </div>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
              Fine-tune colors, artwork geometry, button styling, visualizer, and motion without affecting audio
            </p>
          </div>

          <div className="flex items-center gap-2">
            {settings.activeThemeId !== 'liquid-glass' && (
              <button
                type="button"
                onClick={resetAllThemeDefaults}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] hover:bg-black/8 dark:hover:bg-white/10 border border-black/8 dark:border-white/10 px-3 py-2 text-xs font-medium text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white min-h-[40px] whitespace-nowrap"
              >
                <span>Restore Liquid Glass</span>
              </button>
            )}
            <button
              type="button"
              onClick={resetThemeCustomization}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] hover:bg-black/8 dark:hover:bg-white/10 border border-black/8 dark:border-white/10 px-3.5 py-2 text-xs font-semibold text-[#0F0F16] dark:text-white min-h-[40px] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--xedo-accent-fg)]" />
              <span>Reset to Default</span>
            </button>
          </div>
        </div>

        {/* 1. Accent Color */}
        <div className="space-y-2.5 pt-2 border-t border-black/6 dark:border-white/6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Accent Color</p>
              <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
                Highlights active controls, progress bar, and visualizer glow
              </p>
            </div>
            {custom.accentColor && (
              <button
                type="button"
                onClick={() => updateThemeCustomization({ accentColor: null })}
                className="text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline"
              >
                Use Theme Default
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {THEME_ACCENT_SWATCHES.map((swatch) => {
              const active =
                (custom.accentColor || activeBlueprint.accent.primary).toLowerCase() ===
                swatch.color.toLowerCase();
              return (
                <button
                  key={swatch.color}
                  type="button"
                  aria-label={`Accent ${swatch.label}`}
                  onClick={() => updateThemeCustomization({ accentColor: swatch.color })}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    active
                      ? 'border-white scale-110 ring-2 ring-[var(--xedo-accent-fg)]'
                      : 'border-black/15 dark:border-white/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.color }}
                  title={swatch.label}
                />
              );
            })}
            <label className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/10 px-2.5 py-1.5 text-xs font-mono text-[#0F0F16] dark:text-white cursor-pointer min-h-[36px]">
              <input
                type="color"
                aria-label="Custom accent color picker"
                value={resolvedTheme.accentPrimary}
                onChange={(e) => updateThemeCustomization({ accentColor: e.target.value })}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span>{resolvedTheme.accentPrimary.toUpperCase()}</span>
            </label>
          </div>
        </div>

        {/* 2. Background Color (where supported) */}
        <div className="space-y-2.5 pt-3 border-t border-black/6 dark:border-white/6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Background Color</p>
              <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
                {activeBlueprint.supportsBackgroundOverride
                  ? 'Customize dark canvas surface tone across player and app'
                  : 'Locked to pure #000000 for authentic AMOLED pixel-off battery savings'}
              </p>
            </div>
            {activeBlueprint.supportsBackgroundOverride && custom.backgroundColor && (
              <button
                type="button"
                onClick={() => updateThemeCustomization({ backgroundColor: null })}
                className="text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline"
              >
                Use Theme Default
              </button>
            )}
          </div>

          {activeBlueprint.supportsBackgroundOverride && (
            <div className="flex flex-wrap items-center gap-2.5">
              {THEME_BACKGROUND_SWATCHES.map((swatch) => {
                const active =
                  resolvedTheme.backgroundColor.toLowerCase() === swatch.color.toLowerCase();
                return (
                  <button
                    key={swatch.color}
                    type="button"
                    aria-label={`Background ${swatch.label}`}
                    onClick={() => updateThemeCustomization({ backgroundColor: swatch.color })}
                    className={`w-8 h-8 rounded-xl border-2 transition-transform ${
                      active
                        ? 'border-white scale-110 ring-2 ring-[var(--xedo-accent-fg)]'
                        : 'border-black/15 dark:border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.color }}
                    title={swatch.label}
                  />
                );
              })}
              <label className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/10 px-2.5 py-1.5 text-xs font-mono text-[#0F0F16] dark:text-white cursor-pointer min-h-[36px]">
                <input
                  type="color"
                  aria-label="Custom background color picker"
                  value={resolvedTheme.backgroundColor}
                  onChange={(e) => updateThemeCustomization({ backgroundColor: e.target.value })}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <span>{resolvedTheme.backgroundColor.toUpperCase()}</span>
              </label>
            </div>
          )}
        </div>

        {/* 3. Album Artwork Shape */}
        <div className="space-y-2 pt-3 border-t border-black/6 dark:border-white/6">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Album Artwork Shape</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ARTWORK_SHAPES.map((opt) => {
              const active = resolvedTheme.artworkShape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeCustomization({ artworkShape: opt.id })}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors min-h-[40px] whitespace-nowrap ${
                    active
                      ? 'bg-[var(--xedo-accent)] border-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                      : 'bg-[#F1F1F5] dark:bg-[#111118] border-black/8 dark:border-white/8 text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Control Button Style */}
        <div className="space-y-2 pt-3 border-t border-black/6 dark:border-white/6">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Control Button Style</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BUTTON_STYLES.map((opt) => {
              const active = resolvedTheme.buttonStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeCustomization({ buttonStyle: opt.id })}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors min-h-[40px] whitespace-nowrap ${
                    active
                      ? 'bg-[var(--xedo-accent)] border-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                      : 'bg-[#F1F1F5] dark:bg-[#111118] border-black/8 dark:border-white/8 text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Visualizer Style */}
        <div className="space-y-2 pt-3 border-t border-black/6 dark:border-white/6">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Visualizer Style</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {VISUALIZER_STYLES.map((opt) => {
              const active = resolvedTheme.visualizerStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeCustomization({ visualizerStyle: opt.id })}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors min-h-[40px] whitespace-nowrap ${
                    active
                      ? 'bg-[var(--xedo-accent)] border-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                      : 'bg-[#F1F1F5] dark:bg-[#111118] border-black/8 dark:border-white/8 text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Animation Intensity */}
        <div className="space-y-2 pt-3 border-t border-black/6 dark:border-white/6">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Animation Intensity</p>
          <div className="grid grid-cols-3 gap-2">
            {ANIMATION_INTENSITIES.map((opt) => {
              const active = resolvedTheme.animationIntensity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeCustomization({ animationIntensity: opt.id })}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors min-h-[40px] whitespace-nowrap ${
                    active
                      ? 'bg-[var(--xedo-accent)] border-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                      : 'bg-[#F1F1F5] dark:bg-[#111118] border-black/8 dark:border-white/8 text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
