import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { XedoProvider, useXedo } from './context/XedoContext';
import { EqualizerView } from './components/EqualizerView';
import { HomeView } from './components/HomeView';
import { MusicLibraryView } from './components/MusicLibraryView';
import {
  DesktopGlassNav,
  MiniPlayer,
  MobileBottomNav,
  MobileTopHeader,
  OfflineBannerAndToast,
} from './components/NavigationChrome';
import { NowPlayingView } from './components/NowPlayingView';
import { PlaylistsView } from './components/PlaylistsView';
import { PureAudioView } from './components/PureAudioView';
import { QueueSheet } from './components/QueueSheet';
import { SearchView } from './components/SearchView';
import { AboutView, LibraryHubView, SettingsView } from './components/SettingsAndAboutView';
import { SleepTimerView } from './components/SleepTimerView';
import { OnboardingFlow, SplashScreen } from './components/SplashAndOnboarding';
import { VideoLibraryView, VideoPlayerModal } from './components/VideoLibraryView';

const XedoShell: React.FC = () => {
  const {
    activeSection,
    librarySubScreen,
    setLibrarySubScreen,
    currentTrack,
    settings,
    resolvedTheme,
  } = useXedo();

  const viewKey = activeSection === 'library' ? `library-${librarySubScreen}` : activeSection;
  const isDark = settings.theme === 'dark';

  const renderMainContent = () => {
    if (activeSection === 'home') return <HomeView />;
    if (activeSection === 'music') return <MusicLibraryView />;
    if (activeSection === 'videos') return <VideoLibraryView />;

    if (librarySubScreen === 'playlists') {
      return <PlaylistsView onBack={() => setLibrarySubScreen('hub')} />;
    }
    if (librarySubScreen === 'equalizer') {
      return <EqualizerView onBack={() => setLibrarySubScreen('hub')} />;
    }
    if (librarySubScreen === 'pure-audio') {
      return <PureAudioView onBack={() => setLibrarySubScreen('hub')} />;
    }
    if (librarySubScreen === 'sleep-timer') {
      return <SleepTimerView onBack={() => setLibrarySubScreen('hub')} />;
    }
    if (librarySubScreen === 'settings') {
      return <SettingsView onBack={() => setLibrarySubScreen('hub')} />;
    }
    if (librarySubScreen === 'about') {
      return <AboutView onBack={() => setLibrarySubScreen('hub')} />;
    }
    return <LibraryHubView />;
  };

  return (
    <div
      className={`relative min-h-screen flex flex-col bg-[var(--xedo-bg)] text-[#0F0F16] dark:text-white transition-colors duration-300 overflow-x-clip ${
        isDark && resolvedTheme.blueprint.hasGridBackdrop ? 'xedo-cyber-grid' : ''
      }`}
    >
      {/* Subtle atmospheric refraction glow behind Liquid Glass bars (disabled on AMOLED Black) */}
      {!(isDark && resolvedTheme.isAmoled) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-72 opacity-45 dark:opacity-75"
          style={{
            background:
              'radial-gradient(60% 100% at 50% 0%, var(--xedo-accent-soft) 0%, transparent 75%)',
          }}
        />
      )}

      <DesktopGlassNav />
      <MobileTopHeader />

      <main
        className={`relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 ${
          currentTrack ? 'pb-36 lg:pb-28' : 'pb-24 lg:pb-12'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderMainContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      <MiniPlayer />
      <MobileBottomNav />

      {/* Full-Screen Overlays & Modals */}
      <NowPlayingView />
      <QueueSheet />
      <SearchView />
      <VideoPlayerModal />
      <OnboardingFlow />
      <SplashScreen />
      <OfflineBannerAndToast />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <XedoProvider>
        <XedoShell />
      </XedoProvider>
    </MotionConfig>
  );
}
