import React, { Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { XedoProvider, useXedo } from './context/XedoContext';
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
import { OnboardingFlow, SplashScreen } from './components/SplashAndOnboarding';

const EqualizerView = lazy(() =>
  import('./components/EqualizerView').then((m) => ({ default: m.EqualizerView }))
);
const LibraryHubView = lazy(() =>
  import('./components/SettingsAndAboutView').then((m) => ({ default: m.LibraryHubView }))
);
const PlaylistsView = lazy(() =>
  import('./components/PlaylistsView').then((m) => ({ default: m.PlaylistsView }))
);
const PureAudioView = lazy(() =>
  import('./components/PureAudioView').then((m) => ({ default: m.PureAudioView }))
);
const QueueSheet = lazy(() =>
  import('./components/QueueSheet').then((m) => ({ default: m.QueueSheet }))
);
const SearchView = lazy(() =>
  import('./components/SearchView').then((m) => ({ default: m.SearchView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsAndAboutView').then((m) => ({ default: m.SettingsView }))
);
const AboutView = lazy(() =>
  import('./components/SettingsAndAboutView').then((m) => ({ default: m.AboutView }))
);
const SleepTimerView = lazy(() =>
  import('./components/SleepTimerView').then((m) => ({ default: m.SleepTimerView }))
);
const VideoLibraryView = lazy(() =>
  import('./components/VideoLibraryView').then((m) => ({ default: m.VideoLibraryView }))
);
const VideoPlayerModal = lazy(() =>
  import('./components/VideoLibraryView').then((m) => ({ default: m.VideoPlayerModal }))
);

const XedoShell: React.FC = () => {
  const {
    activeSection,
    librarySubScreen,
    setLibrarySubScreen,
    currentTrack,
    settings,
    mainContainerRef,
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
      id="xedo-main-container"
      ref={mainContainerRef}
      data-player-theme={resolvedTheme.id}
      data-theme-mode={settings.theme}
      data-artwork-shape={resolvedTheme.artworkShape}
      data-button-style={resolvedTheme.buttonStyle}
      data-visualizer-style={resolvedTheme.visualizerStyle}
      data-animation-intensity={resolvedTheme.animationIntensity}
      data-theme-customized={resolvedTheme.hasCustomOverrides ? 'true' : 'false'}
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
            <Suspense fallback={null}>{renderMainContent()}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <MiniPlayer />
      <MobileBottomNav />

      {/* Full-Screen Overlays & Modals */}
      <NowPlayingView />
      <Suspense fallback={null}>
        <QueueSheet />
        <SearchView />
        <VideoPlayerModal />
      </Suspense>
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
