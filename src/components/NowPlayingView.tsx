import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Heart,
  ListMusic,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { audioEngine } from '../audio/audioEngine';
import { useXedo } from '../context/XedoContext';
import { VisualizerStyle } from '../types/media';
import { formatDuration, formatSampleRate } from '../utils/formatters';
import { ArtCover } from './BrandMark';

const VISUALIZER_CYCLE: VisualizerStyle[] = ['bars', 'waveform', 'halo', 'pulse', 'off'];

const VISUALIZER_LABELS: Record<VisualizerStyle, string> = {
  bars: 'Spectrum Bars',
  waveform: 'Waveform',
  halo: 'Radial Halo',
  pulse: 'Minimal Pulse',
  off: 'Off',
};

export const NowPlayingView: React.FC = () => {
  const {
    nowPlayingOpen,
    setNowPlayingOpen,
    currentTrack,
    isPlaying,
    position,
    duration,
    settings,
    resolvedTheme,
    previewThemeId,
    applyTheme,
    cancelThemePreview,
    updateThemeCustomization,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    toggleFavorite,
    togglePureAudioMode,
    setQueueOpen,
    setActiveSection,
    setLibrarySubScreen,
    sleepTimer,
  } = useXedo();

  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const [ambientRgb, setAmbientRgb] = useState(resolvedTheme.accentRgb);
  const [previewVizOverride, setPreviewVizOverride] = useState<VisualizerStyle | null>(null);

  useEffect(() => {
    setPreviewVizOverride(null);
  }, [previewThemeId, resolvedTheme.id]);

  const activeVisualizer = previewVizOverride ?? resolvedTheme.visualizerStyle;

  // Extract subtle dominant ambient tint from album artwork when supported & enabled
  useEffect(() => {
    if (
      !currentTrack?.artworkUrl ||
      !settings.dynamicAlbumColors ||
      !resolvedTheme.blueprint.supportsDynamicArtwork
    ) {
      setAmbientRgb(resolvedTheme.accentRgb);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0,
          g = 0,
          b = 0,
          count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const lum = data[i] + data[i + 1] + data[i + 2];
          if (lum > 60 && lum < 680) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
        }
        if (count > 0) {
          setAmbientRgb(`${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)}`);
        }
      } catch {
        setAmbientRgb(resolvedTheme.accentRgb);
      }
    };
    img.src = currentTrack.artworkUrl;
  }, [
    currentTrack?.artworkUrl,
    settings.dynamicAlbumColors,
    resolvedTheme.blueprint.supportsDynamicArtwork,
    resolvedTheme.accentRgb,
  ]);

  // Real-time Audio Visualizer driven passively by AnalyserNode (never modifies audio graph)
  useEffect(() => {
    if (!nowPlayingOpen || activeVisualizer === 'off') return;
    let rafId = 0;
    let phase = 0;
    const freqData = new Uint8Array(new ArrayBuffer(128));
    const timeData = new Uint8Array(new ArrayBuffer(128));

    const draw = () => {
      const canvas = spectrumCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          phase += resolvedTheme.animationIntensity === 'minimal' ? 0.015 : 0.045;

          const primaryColor = resolvedTheme.accentFgDark;
          const secondaryColor = resolvedTheme.accentSecondary;

          if (activeVisualizer === 'bars') {
            audioEngine.getFrequencyData(freqData);
            const bars = 40;
            const gap = 4;
            const barWidth = (w - gap * (bars - 1)) / bars;

            for (let i = 0; i < bars; i++) {
              const raw = isPlaying ? freqData[i] || 0 : 12 + Math.sin(i * 0.45 + phase * 0.4) * 6;
              const normalized = Math.max(0.08, raw / 255);
              const barHeight = normalized * (h - 6);
              const x = i * (barWidth + gap);
              const y = h - barHeight;

              const grad = ctx.createLinearGradient(0, y, 0, h);
              if (resolvedTheme.id === 'cyber-neon' && i % 3 === 0) {
                grad.addColorStop(0, secondaryColor);
                grad.addColorStop(1, primaryColor);
              } else {
                grad.addColorStop(0, secondaryColor);
                grad.addColorStop(1, resolvedTheme.accentPrimary);
              }
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.roundRect(x, y, barWidth, barHeight, resolvedTheme.id === 'cyber-neon' ? 1 : 3);
              ctx.fill();
            }
          } else if (activeVisualizer === 'waveform') {
            audioEngine.getTimeDomainData(timeData);
            const grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, resolvedTheme.accentPrimary);
            grad.addColorStop(0.5, primaryColor);
            grad.addColorStop(1, secondaryColor);

            ctx.lineWidth = 2.5;
            ctx.strokeStyle = grad;
            ctx.beginPath();
            const sliceWidth = w / timeData.length;
            let x = 0;
            for (let i = 0; i < timeData.length; i++) {
              const v = isPlaying
                ? timeData[i] / 128.0
                : 1.0 + Math.sin(i * 0.14 + phase) * 0.08;
              const y = (v * h) / 2;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
              x += sliceWidth;
            }
            ctx.stroke();

            // Subtle secondary harmonic wave
            ctx.lineWidth = 1.25;
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            x = 0;
            for (let i = 0; i < timeData.length; i++) {
              const v = isPlaying
                ? 1 + ((timeData[i] - 128) / 128) * 0.6
                : 1.0 + Math.cos(i * 0.14 + phase) * 0.05;
              const y = (v * h) / 2;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
              x += sliceWidth;
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
          } else if (activeVisualizer === 'halo') {
            audioEngine.getFrequencyData(freqData);
            const cx = w / 2;
            const cy = h / 2;
            const count = 48;
            const baseR = Math.min(w, h) * 0.28;

            for (let i = 0; i < count; i++) {
              const angle = (i / count) * Math.PI * 2 + phase * 0.2;
              const raw = isPlaying ? freqData[i % 32] || 0 : 18 + Math.sin(i * 0.5 + phase) * 8;
              const len = 4 + (raw / 255) * (Math.min(w, h) * 0.24);
              const x1 = cx + Math.cos(angle) * baseR;
              const y1 = cy + Math.sin(angle) * baseR;
              const x2 = cx + Math.cos(angle) * (baseR + len);
              const y2 = cy + Math.sin(angle) * (baseR + len);

              ctx.strokeStyle = i % 2 === 0 ? primaryColor : secondaryColor;
              ctx.lineWidth = 2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
            }
          } else if (activeVisualizer === 'pulse') {
            audioEngine.getFrequencyData(freqData);
            let avg = 0;
            for (let i = 0; i < 24; i++) avg += freqData[i] || 0;
            avg = isPlaying ? avg / (24 * 255) : 0.14 + Math.sin(phase * 0.5) * 0.04;

            const midY = h / 2;
            const grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, 'transparent');
            grad.addColorStop(0.5, primaryColor);
            grad.addColorStop(1, 'transparent');

            ctx.fillStyle = grad;
            const thickness = 2 + avg * 10;
            ctx.beginPath();
            ctx.roundRect(w * 0.1, midY - thickness / 2, w * 0.8, thickness, 999);
            ctx.fill();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [nowPlayingOpen, isPlaying, activeVisualizer, resolvedTheme]);

  const cycleVisualizer = () => {
    const idx = VISUALIZER_CYCLE.indexOf(activeVisualizer);
    const next = VISUALIZER_CYCLE[(idx + 1) % VISUALIZER_CYCLE.length];
    if (previewThemeId) {
      setPreviewVizOverride(next);
    } else {
      updateThemeCustomization({ visualizerStyle: next });
    }
  };

  const safeDur = duration > 0 ? duration : currentTrack?.duration || 1;
  const pct = Math.min(100, Math.max(0, (position / safeDur) * 100));
  const isDark = settings.theme === 'dark';
  const motionDisabled = resolvedTheme.animationIntensity === 'minimal';

  // Artwork container styling per shape
  const artworkWrapperClass =
    resolvedTheme.artworkShape === 'circle'
      ? 'rounded-full p-1.5'
      : resolvedTheme.artworkShape === 'sharp'
        ? 'rounded-sm p-1'
        : resolvedTheme.artworkShape === 'floating'
          ? 'rounded-3xl p-2.5 backdrop-blur-xl'
          : 'rounded-3xl p-1.5';

  const artworkImageRadiusClass =
    resolvedTheme.artworkShape === 'circle'
      ? 'rounded-full'
      : resolvedTheme.artworkShape === 'sharp'
        ? 'rounded-[2px]'
        : 'rounded-[20px]';

  const shouldSpinArtwork =
    resolvedTheme.artworkShape === 'circle' && !motionDisabled;

  const shouldSpinHaloRing =
    resolvedTheme.artworkShape !== 'circle' &&
    resolvedTheme.blueprint.rotateArtworkByDefault &&
    !motionDisabled;

  // Play button styling per control style
  const playButtonStyle: React.CSSProperties =
    resolvedTheme.buttonStyle === 'monochrome'
      ? {
          backgroundColor: isDark ? '#FFFFFF' : '#0F0F16',
          color: isDark ? '#000000' : '#FFFFFF',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.4)' : 'rgba(15,23,42,0.2)'}`,
        }
      : resolvedTheme.buttonStyle === 'tech'
        ? {
            backgroundColor: resolvedTheme.accentSoft,
            color: resolvedTheme.accentFgDark,
            border: `1.5px solid ${resolvedTheme.accentFgDark}`,
            boxShadow: `0 0 22px ${resolvedTheme.accentGlow}`,
          }
        : resolvedTheme.buttonStyle === 'glass'
          ? {
              background: isDark
                ? `linear-gradient(180deg, rgba(255,255,255,0.18) 0%, ${resolvedTheme.accentSoft} 100%)`
                : 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(226,232,240,0.85) 100%)',
              color: isDark ? '#FFFFFF' : '#0F0F16',
              border: `1px solid ${resolvedTheme.glassBorder}`,
              backdropFilter: 'blur(16px)',
              boxShadow: `0 10px 30px ${resolvedTheme.accentGlow}`,
            }
          : {
              backgroundColor: resolvedTheme.accentPrimary,
              color: resolvedTheme.ctaText,
              boxShadow: `0 12px 32px ${resolvedTheme.accentGlow}`,
            };

  const secondaryTransportClass =
    resolvedTheme.buttonStyle === 'monochrome'
      ? 'border border-black/15 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10 rounded-full'
      : resolvedTheme.buttonStyle === 'tech'
        ? 'border border-black/10 dark:border-white/15 hover:border-[var(--xedo-accent-fg)] rounded-lg'
        : resolvedTheme.buttonStyle === 'glass'
          ? 'bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/15 hover:bg-black/10 dark:hover:bg-white/15 backdrop-blur-md rounded-2xl'
          : 'hover:bg-black/5 dark:hover:bg-white/10 rounded-xl';

  const progressTrackBackground =
    resolvedTheme.id === 'cyber-neon'
      ? `linear-gradient(to right, ${resolvedTheme.accentFgDark} 0%, ${resolvedTheme.accentSecondary} ${pct}%, rgba(161,161,170,0.25) ${pct}%)`
      : resolvedTheme.id === 'sunset-orange'
        ? `linear-gradient(to right, #EA580C 0%, #FBBF24 ${pct}%, rgba(161,161,170,0.25) ${pct}%)`
        : resolvedTheme.isAmoled
          ? `linear-gradient(to right, ${isDark ? '#FFFFFF' : '#0F0F16'} ${pct}%, rgba(161,161,170,0.25) ${pct}%)`
          : `linear-gradient(to right, ${resolvedTheme.accentPrimary} 0%, ${resolvedTheme.accentFgDark} ${pct}%, rgba(161,161,170,0.26) ${pct}%)`;

  const containerBackgroundStyle: React.CSSProperties = !isDark
    ? {
        backgroundColor: '#F8F8FA',
        backgroundImage:
          resolvedTheme.isAmoled
            ? 'none'
            : `radial-gradient(circle at 50% 18%, rgba(${ambientRgb}, 0.14) 0%, rgba(248, 248, 250, 0.96) 62%, #F8F8FA 100%)`,
      }
    : resolvedTheme.isAmoled
      ? {
          backgroundColor: '#000000',
          backgroundImage: 'none',
        }
      : {
          backgroundColor: resolvedTheme.backgroundColor,
          backgroundImage:
            settings.dynamicAlbumColors && resolvedTheme.blueprint.supportsDynamicArtwork
              ? `radial-gradient(circle at 50% 18%, rgba(${ambientRgb}, 0.25) 0%, transparent 56%), ${resolvedTheme.nowPlayingGradient}`
              : resolvedTheme.nowPlayingGradient,
        };

  return (
    <AnimatePresence>
      {nowPlayingOpen && currentTrack && (
        <motion.div
          initial={{ opacity: 0, y: motionDisabled ? 0 : 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: motionDisabled ? 0 : 20 }}
          transition={
            motionDisabled
              ? { duration: 0.12 }
              : { type: 'spring', stiffness: 320, damping: 30 }
          }
          className={`fixed inset-0 z-50 flex flex-col text-[#0F0F16] dark:text-white overflow-y-auto transition-colors duration-300 ${
            isDark && resolvedTheme.blueprint.hasGridBackdrop ? 'xedo-cyber-grid' : ''
          }`}
          style={containerBackgroundStyle}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 sm:px-8 pt-4 pb-2 shrink-0">
            <button
              type="button"
              aria-label="Minimize Now Playing"
              onClick={() => (previewThemeId ? cancelThemePreview() : setNowPlayingOpen(false))}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <ChevronDown className="w-6 h-6" />
            </button>

            <div className="text-center min-w-0 px-2">
              <p className="text-[11px] font-medium text-[#52525E] dark:text-[#A1A1AA] tracking-wide">
                {resolvedTheme.name}
              </p>
              <p className="text-xs font-semibold truncate max-w-[200px] sm:max-w-xs">
                {currentTrack.album}
              </p>
            </div>

            <button
              type="button"
              onClick={() => togglePureAudioMode()}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-mono font-semibold border transition-colors min-h-[40px] whitespace-nowrap ${
                settings.pureAudioMode
                  ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)] text-[var(--xedo-accent-fg)]'
                  : 'bg-black/5 dark:bg-white/10 border-black/10 dark:border-white/15 text-[#52525E] dark:text-[#A1A1AA]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{settings.pureAudioMode ? 'PURE AUDIO' : 'DSP EQ'}</span>
            </button>
          </div>

          {/* Non-Destructive Theme Preview Bar */}
          {previewThemeId && (
            <div className="px-4 sm:px-8 pt-1 pb-1 shrink-0">
              <div className="max-w-2xl mx-auto rounded-2xl liquid-glass px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F0F16] dark:text-white truncate">
                    Previewing {resolvedTheme.name}
                  </p>
                  <p className="text-[11px] text-[#52525E] dark:text-[#A1A1AA] truncate">
                    Playback & Pure Audio settings remain untouched
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={cancelThemePreview}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-black/8 dark:bg-white/10 hover:bg-black/12 dark:hover:bg-white/15 px-3 py-1.5 text-xs font-medium min-h-[38px] whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTheme(previewThemeId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] text-[var(--xedo-cta-text)] px-3.5 py-1.5 text-xs font-semibold min-h-[38px] whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply Theme</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Content */}
          <div className="flex-1 flex flex-col items-center justify-center max-w-2xl w-full mx-auto px-6 py-4 gap-5">
            {/* Artwork Presentation */}
            <div className="relative flex items-center justify-center">
              {resolvedTheme.blueprint.hasGlowEffects && (
                <div
                  className={`absolute -inset-5 rounded-full blur-2xl opacity-35 pointer-events-none ${
                    resolvedTheme.animationIntensity === 'full' ? 'animate-ambient-float' : ''
                  }`}
                  style={{ backgroundColor: `rgb(${ambientRgb})` }}
                  aria-hidden="true"
                />
              )}

              {shouldSpinHaloRing && (
                <div
                  aria-hidden="true"
                  className={`absolute -inset-3 rounded-full border border-dashed opacity-45 pointer-events-none ${
                    isPlaying ? 'animate-album-spin' : 'animate-album-spin-paused'
                  }`}
                  style={{ borderColor: resolvedTheme.accentFgDark }}
                />
              )}

              <motion.div
                key={`${resolvedTheme.id}-${resolvedTheme.artworkShape}`}
                initial={motionDisabled ? false : { scale: 0.96, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className={`relative w-60 h-60 sm:w-72 sm:h-72 border transition-all duration-300 ${artworkWrapperClass} ${
                  shouldSpinArtwork
                    ? isPlaying
                      ? 'animate-album-spin'
                      : 'animate-album-spin-paused'
                    : ''
                }`}
                style={{
                  backgroundColor:
                    resolvedTheme.artworkShape === 'floating'
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'transparent',
                  borderColor:
                    resolvedTheme.id === 'rose-gold'
                      ? 'rgba(244, 198, 202, 0.45)'
                      : resolvedTheme.id === 'cyber-neon'
                        ? resolvedTheme.accentFgDark
                        : resolvedTheme.isAmoled
                          ? 'rgba(255, 255, 255, 0.22)'
                          : resolvedTheme.glassBorder,
                  boxShadow: resolvedTheme.blueprint.hasGlowEffects
                    ? `0 22px 54px -12px ${resolvedTheme.accentGlow}`
                    : 'none',
                }}
              >
                <ArtCover
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  variant="album"
                  className={`w-full h-full ${artworkImageRadiusClass}`}
                />
                {resolvedTheme.artworkShape === 'circle' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="w-7 h-7 rounded-full bg-black/75 border border-white/25 shadow-inner" />
                  </div>
                )}
              </motion.div>
            </div>

            {/* Title, Artist, Format Metadata & Favorite */}
            <div className="w-full flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1
                  className={`text-2xl sm:text-3xl truncate ${resolvedTheme.blueprint.typography.titleClass}`}
                >
                  {currentTrack.title}
                </h1>
                <p
                  className={`mt-1 text-sm sm:text-base text-[#52525E] dark:text-[#A1A1AA] truncate ${resolvedTheme.blueprint.typography.metaClass}`}
                >
                  {currentTrack.artist} · {currentTrack.album}
                </p>
                <p className="mt-1 text-xs font-mono text-[#52525E] dark:text-[#A1A1AA]">
                  {currentTrack.format} · {formatSampleRate(currentTrack.sampleRate)} · {currentTrack.bitrate} kbps
                </p>
              </div>
              <button
                type="button"
                aria-label={currentTrack.isFavorite ? 'Remove favorite' : 'Favorite track'}
                onClick={() => toggleFavorite(currentTrack.id)}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                  currentTrack.isFavorite
                    ? 'text-[var(--xedo-accent-fg)]'
                    : 'text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                }`}
              >
                <Heart className={`w-6 h-6 ${currentTrack.isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Theme-Aware Audio Visualizer */}
            <div className="w-full">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-[#52525E] dark:text-[#A1A1AA]">
                  {settings.pureAudioMode ? 'Pure Audio Signal (Effects Bypassed)' : 'Equalizer DSP Active'}
                </span>
                <button
                  type="button"
                  onClick={cycleVisualizer}
                  className="text-[11px] font-medium text-[var(--xedo-accent-fg)] hover:underline py-1"
                >
                  Visualizer: {VISUALIZER_LABELS[activeVisualizer]}
                </button>
              </div>
              {activeVisualizer !== 'off' && (
                <canvas
                  ref={spectrumCanvasRef}
                  width={560}
                  height={activeVisualizer === 'halo' ? 76 : 52}
                  className={`w-full rounded-xl px-2 py-1 border ${
                    activeVisualizer === 'halo' ? 'h-[76px]' : 'h-[52px]'
                  } ${
                    resolvedTheme.isAmoled
                      ? 'bg-black border-white/12'
                      : 'bg-black/5 dark:bg-white/[0.03] border-black/5 dark:border-white/8'
                  }`}
                />
              )}
            </div>

            {/* Interactive Progress Bar */}
            <div className="w-full space-y-1.5">
              <input
                type="range"
                aria-label="Seek playback position"
                min={0}
                max={safeDur}
                step={0.1}
                value={Math.min(position, safeDur)}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                className="w-full xedo-slider"
                style={{
                  background: progressTrackBackground,
                  height: '4px',
                  borderRadius: '9999px',
                }}
              />
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#52525E] dark:text-[#A1A1AA]">
                <span>{formatDuration(position)}</span>
                <span>{formatDuration(safeDur)}</span>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="w-full flex items-center justify-between max-w-md">
              <button
                type="button"
                aria-label="Toggle Shuffle"
                onClick={toggleShuffle}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                  settings.shuffle ? 'text-[var(--xedo-accent-fg)]' : 'text-[#52525E] dark:text-[#A1A1AA]'
                }`}
              >
                <Shuffle className="w-5 h-5" />
              </button>

              <button
                type="button"
                aria-label="Previous Track"
                onClick={playPrevious}
                className={`min-w-[48px] min-h-[48px] flex items-center justify-center transition-colors ${secondaryTransportClass}`}
              >
                <SkipBack className="w-6 h-6 fill-current" />
              </button>

              <motion.button
                whileTap={motionDisabled ? undefined : { scale: 0.92 }}
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                onClick={togglePlayPause}
                style={playButtonStyle}
                className={`w-16 h-16 flex items-center justify-center transition-all ${
                  resolvedTheme.buttonStyle === 'tech' ? 'rounded-2xl' : 'rounded-full'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-1" />
                )}
              </motion.button>

              <button
                type="button"
                aria-label="Next Track"
                onClick={() => playNext(true)}
                className={`min-w-[48px] min-h-[48px] flex items-center justify-center transition-colors ${secondaryTransportClass}`}
              >
                <SkipForward className="w-6 h-6 fill-current" />
              </button>

              <button
                type="button"
                aria-label={`Repeat mode: ${settings.repeatMode}`}
                onClick={cycleRepeat}
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                  settings.repeatMode !== 'off' ? 'text-[var(--xedo-accent-fg)]' : 'text-[#52525E] dark:text-[#A1A1AA]'
                }`}
              >
                {settings.repeatMode === 'one' ? (
                  <Repeat1 className="w-5 h-5" />
                ) : (
                  <Repeat className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Utility Row: Queue, Equalizer, Sleep Timer */}
            <div className="w-full flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (previewThemeId) cancelThemePreview();
                  setQueueOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 px-4 py-2 text-xs font-medium min-h-[44px] border border-transparent dark:border-white/8"
              >
                <ListMusic className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                <span>Queue</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (previewThemeId) cancelThemePreview();
                  else setNowPlayingOpen(false);
                  setActiveSection('library');
                  setLibrarySubScreen('equalizer');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 px-4 py-2 text-xs font-medium min-h-[44px] border border-transparent dark:border-white/8"
              >
                <Sliders className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                <span>Equalizer</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (previewThemeId) cancelThemePreview();
                  else setNowPlayingOpen(false);
                  setActiveSection('library');
                  setLibrarySubScreen('sleep-timer');
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium min-h-[44px] border ${
                  sleepTimer.active
                    ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)] text-[var(--xedo-accent-fg)]'
                    : 'bg-black/5 dark:bg-white/8 border-transparent dark:border-white/8 hover:bg-black/10 dark:hover:bg-white/12'
                }`}
              >
                <Moon className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                <span>
                  {sleepTimer.active
                    ? sleepTimer.mode === 'end-of-song'
                      ? 'After Song'
                      : formatDuration(sleepTimer.remainingSeconds)
                    : 'Timer'}
                </span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
