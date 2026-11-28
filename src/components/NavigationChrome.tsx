import React, { useRef } from 'react';
import {
  Disc,
  Film,
  FolderPlus,
  Home,
  Library,
  Pause,
  Play,
  Search,
  SkipForward,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useXedo } from '../context/XedoContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import { NAV_LABELS } from '../utils/formatters';
import { ArtCover, BrandMark } from './BrandMark';

export const DesktopGlassNav: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    setLibrarySubScreen,
    setSearchOpen,
    settings,
    importFiles,
  } = useXedo();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const labels = NAV_LABELS[settings.language] || NAV_LABELS.en;

  const navItems = [
    { id: 'home' as const, label: labels.home },
    { id: 'music' as const, label: labels.music },
    { id: 'videos' as const, label: labels.videos },
    { id: 'library' as const, label: labels.library },
  ];

  return (
    <div className="hidden lg:block sticky top-3 z-40 px-6 lg:px-8 pt-3 pointer-events-none">
      <header className="pointer-events-auto relative max-w-7xl mx-auto h-[60px] px-4 rounded-full flex items-center justify-between gap-8 liquid-glass overflow-hidden">
        {/* Specular liquid top sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/70 dark:via-blue-200/45 to-transparent"
        />

        {/* Zone 1: Single-line Brand Wordmark */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={() => setActiveSection('home')}
          className="flex items-center gap-2.5 pl-1 whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <BrandMark size={28} />
          <span className="font-display text-lg font-bold tracking-tight text-[#0F0F16] dark:text-white whitespace-nowrap shrink-0">
            XE DO
          </span>
        </motion.button>

        {/* Zone 2: Liquid Glass Pill Navigation Links */}
        <nav className="flex items-center gap-1.5" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  if (item.id === 'library') setLibrarySubScreen('hub');
                }}
                className={`relative px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  active
                    ? 'text-[var(--xedo-accent-fg)]'
                    : 'text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-liquid-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
                    className="absolute inset-0 rounded-full liquid-glass-pill"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-full text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{labels.search}</span>
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0 pr-0.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*,video/*,.mp3,.wav,.flac,.aac,.m4a,.ogg,.opus,.mp4,.mkv,.mov,.avi,.webm"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) importFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              backgroundColor: 'var(--xedo-accent)',
              color: 'var(--xedo-cta-text)',
              boxShadow: '0 4px 16px var(--xedo-accent-soft)',
            }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 min-h-[40px] whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Import Media</span>
          </motion.button>
        </div>
      </header>
    </div>
  );
};

export const MobileTopHeader: React.FC = () => {
  const { setSearchOpen, importFiles } = useXedo();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header
      style={{ top: 'max(0.5rem, env(safe-area-inset-top))' }}
      className="lg:hidden sticky mx-3 mt-2 z-30 h-[48px] flex items-center justify-between px-3.5 rounded-2xl liquid-glass"
    >
      <div className="flex items-center gap-2.5 shrink-0">
        <BrandMark size={24} />
        <span className="font-display text-base font-bold tracking-tight text-[#0F0F16] dark:text-white whitespace-nowrap">
          XE DO
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="audio/*,video/*,.mp3,.wav,.flac,.aac,.m4a,.ogg,.opus,.mp4,.mkv,.mov,.avi,.webm"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) importFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          aria-label="Import local audio or video"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white"
        >
          <FolderPlus className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Global Search"
          onClick={() => setSearchOpen(true)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export const MiniPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    position,
    duration,
    togglePlayPause,
    playNext,
    setNowPlayingOpen,
    settings,
  } = useXedo();

  const progress = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <AnimatePresence>
      {currentTrack && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-3 right-3 lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2 lg:w-[min(92vw,720px)] z-30 rounded-2xl overflow-hidden liquid-glass"
        >
          {/* Thin accent progress strip */}
          <div className="h-[2px] w-full bg-black/8 dark:bg-white/10">
            <div
              className="h-full transition-all duration-150"
              style={{ width: `${progress}%`, backgroundColor: 'var(--xedo-accent-fg)' }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-3 sm:px-4 h-[56px]">
            <button
              type="button"
              onClick={() => setNowPlayingOpen(true)}
              className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[44px]"
            >
              <ArtCover
                src={currentTrack.artworkUrl}
                alt={currentTrack.title}
                className="w-10 h-10 rounded-xl shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                  {currentTrack.title}
                </p>
                <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                  {currentTrack.artist}
                  {settings.pureAudioMode && (
                    <span
                      className="ml-2 font-mono text-[11px]"
                      style={{ color: 'var(--xedo-accent-fg)' }}
                    >
                      · PURE AUDIO
                    </span>
                  )}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlayPause();
                }}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#0F0F16] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                aria-label="Next Track"
                onClick={(e) => {
                  e.stopPropagation();
                  playNext(true);
                }}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#0F0F16] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <SkipForward className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileBottomNav: React.FC = () => {
  const { activeSection, setActiveSection, setLibrarySubScreen, settings } = useXedo();
  const labels = NAV_LABELS[settings.language] || NAV_LABELS.en;

  const tabs = [
    { id: 'home' as const, label: labels.home, icon: Home },
    { id: 'music' as const, label: labels.music, icon: Disc },
    { id: 'videos' as const, label: labels.videos, icon: Film },
    { id: 'library' as const, label: labels.library, icon: Library },
  ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="lg:hidden fixed bottom-[max(0.625rem,env(safe-area-inset-bottom))] left-3 right-3 z-40 h-[58px] px-1.5 rounded-[22px] liquid-glass grid grid-cols-4 items-center overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/60 dark:via-blue-200/40 to-transparent"
      />
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeSection === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveSection(tab.id);
              if (tab.id === 'library') setLibrarySubScreen('hub');
            }}
            className={`relative flex flex-col items-center justify-center min-h-[46px] rounded-2xl transition-colors ${
              active
                ? 'text-[var(--xedo-accent-fg)]'
                : 'text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="mobile-liquid-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
                className="absolute inset-0.5 rounded-2xl liquid-glass-pill"
                aria-hidden="true"
              />
            )}
            <Icon className="relative z-10 w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
            <span className="relative z-10 text-[10px] font-medium tracking-tight mt-0.5 whitespace-nowrap">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export const OfflineBannerAndToast: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { toastMessage } = useXedo();
  const { needRefresh, applyUpdate, dismissUpdate } = usePWAUpdate();

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="fixed top-16 lg:top-20 right-4 z-50 rounded-xl liquid-glass px-3.5 py-2 text-xs font-medium text-[#0F0F16] dark:text-white shadow-lg"
        >
          Offline Mode · Local Library Ready
        </div>
      )}

      <AnimatePresence>
        {needRefresh && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-16 lg:top-20 left-1/2 -translate-x-1/2 z-50 rounded-2xl liquid-glass px-4 py-2.5 flex items-center gap-3 shadow-2xl"
          >
            <span className="text-xs font-medium text-[#0F0F16] dark:text-white whitespace-nowrap">
              New XE DO version ready
            </span>
            <button
              type="button"
              onClick={applyUpdate}
              className="rounded-lg bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)] px-3 py-1 text-xs font-semibold min-h-[32px] whitespace-nowrap"
            >
              Update
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              className="text-xs text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white px-1.5 py-1 min-h-[32px]"
            >
              Later
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="fixed bottom-36 lg:bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-2xl liquid-glass px-4 py-2.5 text-xs sm:text-sm font-medium text-[#0F0F16] dark:text-white shadow-2xl whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
