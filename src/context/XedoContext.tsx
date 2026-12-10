import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { audioEngine } from '../audio/audioEngine';
import {
  importAudioFile,
  importVideoFile,
  isSupportedAudioFile,
  isSupportedVideoFile,
} from '../audio/mediaImport';
import { xedoDb } from '../db/xedoDb';
import { ResolvedPlayerTheme, getThemeBlueprint, resolvePlayerTheme } from '../themes/playerThemes';
import {
  BUILT_IN_EQ_PRESETS,
  DEFAULT_THEME_CUSTOMIZATION,
  DEFAULT_USER_SETTINGS,
  EqualizerPreset,
  LibrarySubScreen,
  MainSection,
  MusicTab,
  PlayerThemeId,
  Playlist,
  RepeatMode,
  SleepTimerState,
  ThemeCustomization,
  Track,
  UserSettings,
  VideoItem,
} from '../types/media';

interface XedoContextValue {
  ready: boolean;
  showSplash: boolean;
  dismissSplash: () => void;

  tracks: Track[];
  videos: VideoItem[];
  playlists: Playlist[];
  eqPresets: EqualizerPreset[];
  activePreset: EqualizerPreset;
  settings: UserSettings;

  // Navigation & Overlays
  activeSection: MainSection;
  setActiveSection: (section: MainSection) => void;
  musicTab: MusicTab;
  setMusicTab: (tab: MusicTab) => void;
  librarySubScreen: LibrarySubScreen;
  setLibrarySubScreen: (sub: LibrarySubScreen) => void;
  nowPlayingOpen: boolean;
  setNowPlayingOpen: (open: boolean) => void;
  queueOpen: boolean;
  setQueueOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  activeVideoId: string | null;
  openVideoPlayer: (videoId: string) => void;
  closeVideoPlayer: () => void;

  // Audio playback state
  currentTrack: Track | null;
  queueIds: string[];
  historyIds: string[];
  isPlaying: boolean;
  position: number;
  duration: number;
  toastMessage: string | null;
  notify: (msg: string) => void;

  // Playback actions
  playTrack: (trackId: string, customQueueIds?: string[], startPos?: number) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  playNext: (manual?: boolean) => Promise<void>;
  playPrevious: () => Promise<void>;
  seekTo: (seconds: number) => void;
  playNextInQueue: (trackId: string) => void;
  addToQueue: (trackIds: string[]) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIdx: number, toIdx: number) => void;
  clearQueue: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleFavorite: (trackId: string) => void;
  setMultipleFavorites: (trackIds: string[], favorite: boolean) => void;

  // Pure Audio & Equalizer
  togglePureAudioMode: (force?: boolean) => void;
  selectEqPreset: (presetId: string) => void;
  updateActiveEqValues: (patch: Partial<Omit<EqualizerPreset, 'id' | 'name' | 'isBuiltIn'>>) => void;
  saveCustomEqPreset: (name: string) => void;
  deleteCustomEqPreset: (id: string) => void;

  // Sleep Timer
  sleepTimer: SleepTimerState;
  startSleepTimer: (minutes: number) => void;
  startSleepAfterCurrentSong: () => void;
  cancelSleepTimer: () => void;

  // Playlists
  createPlaylist: (name: string, description?: string, initialTrackIds?: string[]) => Playlist;
  renamePlaylist: (id: string, name: string, description?: string) => void;
  deletePlaylist: (id: string) => void;
  addTracksToPlaylist: (playlistId: string, trackIds: string[]) => void;
  removeTrackFromPlaylist: (playlistId: string, index: number) => void;
  reorderPlaylistTrack: (playlistId: string, fromIdx: number, toIdx: number) => void;
  setPlaylistArtwork: (playlistId: string, artworkDataUrl: string) => void;
  playPlaylist: (playlistId: string, shuffle?: boolean) => Promise<void>;

  // Library & Import
  importFiles: (files: FileList | File[]) => Promise<{ audioCount: number; videoCount: number }>;
  rescanMedia: () => Promise<void>;
  removeTrack: (trackId: string) => Promise<void>;
  removeVideo: (videoId: string) => Promise<void>;
  saveVideoProgress: (videoId: string, position: number) => void;

  // Settings & Player Themes
  updateSettings: (patch: Partial<UserSettings>) => void;
  resetOnboarding: () => void;
  mainContainerRef: React.RefObject<HTMLDivElement | null>;
  resolvedTheme: ResolvedPlayerTheme;
  previewThemeId: PlayerThemeId | null;
  startThemePreview: (id: PlayerThemeId) => Promise<void>;
  cancelThemePreview: () => void;
  applyTheme: (id: PlayerThemeId) => void;
  updateThemeCustomization: (patch: Partial<ThemeCustomization>) => void;
  resetThemeCustomization: () => void;
  resetAllThemeDefaults: () => void;
}

const XedoContext = createContext<XedoContextValue | null>(null);

export const XedoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [eqPresets, setEqPresets] = useState<EqualizerPreset[]>(BUILT_IN_EQ_PRESETS);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);

  const [activeSection, setActiveSection] = useState<MainSection>('home');
  const [musicTab, setMusicTab] = useState<MusicTab>('songs');
  const [librarySubScreen, setLibrarySubScreen] = useState<LibrarySubScreen>('hub');
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [previewThemeId, setPreviewThemeId] = useState<PlayerThemeId | null>(null);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedPlayerTheme>(() =>
    resolvePlayerTheme(DEFAULT_USER_SETTINGS.activeThemeId, DEFAULT_USER_SETTINGS.themeCustomization)
  );
  const mainContainerRef = useRef<HTMLDivElement | null>(null);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [historyIds, setHistoryIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    active: false,
    mode: 'duration',
    endsAt: null,
    totalMinutes: 0,
    remainingSeconds: 0,
  });

  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const videosRef = useRef(videos);
  videosRef.current = videos;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const currentTrackIdRef = useRef(currentTrackId);
  currentTrackIdRef.current = currentTrackId;
  const queueIdsRef = useRef(queueIds);
  queueIdsRef.current = queueIds;
  const historyIdsRef = useRef(historyIds);
  historyIdsRef.current = historyIds;
  const sleepTimerRef = useRef(sleepTimer);
  sleepTimerRef.current = sleepTimer;
  const activeSectionRef = useRef(activeSection);
  activeSectionRef.current = activeSection;
  const librarySubScreenRef = useRef(librarySubScreen);
  librarySubScreenRef.current = librarySubScreen;
  const nowPlayingOpenRef = useRef(nowPlayingOpen);
  nowPlayingOpenRef.current = nowPlayingOpen;
  const queueOpenRef = useRef(queueOpen);
  queueOpenRef.current = queueOpen;
  const searchOpenRef = useRef(searchOpen);
  searchOpenRef.current = searchOpen;
  const activeVideoIdRef = useRef(activeVideoId);
  activeVideoIdRef.current = activeVideoId;
  const previewThemeIdRef = useRef(previewThemeId);
  previewThemeIdRef.current = previewThemeId;
  const positionRef = useRef(position);
  positionRef.current = position;

  const toastTimeoutRef = useRef<number | null>(null);
  const lastSavedPosTimeRef = useRef<number>(0);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId]
  );

  const activePreset = useMemo(
    () =>
      eqPresets.find((p) => p.id === settings.activeEqPresetId) ??
      eqPresets[0] ??
      BUILT_IN_EQ_PRESETS[0],
    [eqPresets, settings.activeEqPresetId]
  );

  // Synchronize resolvedTheme state whenever active theme, preview theme, or customization changes
  useEffect(() => {
    const nextResolved = previewThemeId
      ? resolvePlayerTheme(previewThemeId, DEFAULT_THEME_CUSTOMIZATION)
      : resolvePlayerTheme(
          settings.activeThemeId || 'liquid-glass',
          settings.themeCustomization
        );
    setResolvedTheme(nextResolved);
  }, [previewThemeId, settings.activeThemeId, settings.themeCustomization]);

  // Apply theme data-attributes to both <html> and the main container so index.css CSS variables
  // activate cleanly without touching or interrupting active audioEngine playback.
  useEffect(() => {
    const root = document.documentElement;
    const mainEl = mainContainerRef.current;
    const isDark = settings.theme === 'dark';

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const applyDataAttributes = (el: HTMLElement | null) => {
      if (!el) return;
      el.setAttribute('data-player-theme', resolvedTheme.id);
      el.setAttribute('data-theme-mode', settings.theme);
      el.setAttribute('data-artwork-shape', resolvedTheme.artworkShape);
      el.setAttribute('data-button-style', resolvedTheme.buttonStyle);
      el.setAttribute('data-visualizer-style', resolvedTheme.visualizerStyle);
      el.setAttribute('data-animation-intensity', resolvedTheme.animationIntensity);
      el.setAttribute('data-theme-customized', resolvedTheme.hasCustomOverrides ? 'true' : 'false');
    };

    applyDataAttributes(root);
    applyDataAttributes(mainEl);

    const customVarKeys = [
      '--xedo-accent',
      '--xedo-accent-hover',
      '--xedo-accent-fg',
      '--xedo-accent-secondary',
      '--xedo-accent-soft',
      '--xedo-accent-border',
      '--xedo-accent-glow',
      '--xedo-cta-text',
      '--xedo-bg',
      '--xedo-card',
      '--xedo-elevated',
      '--xedo-border',
      '--xedo-glass-start',
      '--xedo-glass-end',
      '--xedo-glass-border',
    ];

    const syncCustomOverrides = (el: HTMLElement | null) => {
      if (!el) return;
      if (!resolvedTheme.hasCustomOverrides) {
        // Let [data-player-theme="..."] CSS variables in index.css drive the palette cleanly
        for (const prop of customVarKeys) {
          el.style.removeProperty(prop);
        }
        return;
      }

      el.style.setProperty('--xedo-accent', resolvedTheme.accentPrimary);
      el.style.setProperty('--xedo-accent-hover', resolvedTheme.accentHover);
      el.style.setProperty(
        '--xedo-accent-fg',
        isDark ? resolvedTheme.accentFgDark : resolvedTheme.accentFgLight
      );
      el.style.setProperty('--xedo-accent-secondary', resolvedTheme.accentSecondary);
      el.style.setProperty('--xedo-accent-soft', resolvedTheme.accentSoft);
      el.style.setProperty('--xedo-accent-border', resolvedTheme.accentBorder);
      el.style.setProperty('--xedo-accent-glow', resolvedTheme.accentGlow);
      el.style.setProperty('--xedo-cta-text', resolvedTheme.ctaText);

      if (isDark) {
        el.style.setProperty('--xedo-bg', resolvedTheme.backgroundColor);
        el.style.setProperty('--xedo-card', resolvedTheme.cardBg);
        el.style.setProperty('--xedo-elevated', resolvedTheme.elevatedBg);
        el.style.setProperty('--xedo-border', resolvedTheme.border);
        el.style.setProperty('--xedo-glass-start', resolvedTheme.glassStart);
        el.style.setProperty('--xedo-glass-end', resolvedTheme.glassEnd);
        el.style.setProperty('--xedo-glass-border', resolvedTheme.glassBorder);
      } else {
        el.style.removeProperty('--xedo-bg');
        el.style.removeProperty('--xedo-card');
        el.style.removeProperty('--xedo-elevated');
        el.style.removeProperty('--xedo-border');
        el.style.removeProperty('--xedo-glass-start');
        el.style.removeProperty('--xedo-glass-end');
        el.style.removeProperty('--xedo-glass-border');
      }
    };

    syncCustomOverrides(root);
    syncCustomOverrides(mainEl);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? resolvedTheme.backgroundColor : '#F8F8FA');
    }

    if (Capacitor.isNativePlatform()) {
      const barColor = isDark ? resolvedTheme.backgroundColor : '#F8F8FA';
      StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => undefined);
      StatusBar.setBackgroundColor({ color: barColor }).catch(() => undefined);
    }
  }, [settings.theme, resolvedTheme]);

  // Sync audioEngine with Pure Audio / EQ / Playback speed
  useEffect(() => {
    audioEngine.setPureAudioMode(settings.pureAudioMode);
    audioEngine.setEqPreset(activePreset);
    audioEngine.setPlaybackSpeed(settings.playbackSpeed);
  }, [settings.pureAudioMode, settings.playbackSpeed, activePreset]);

  const persistPlaybackState = useCallback(
    (trackId: string | null, q: string[], hist: string[], pos: number) => {
      xedoDb
        .savePlaybackState({
          id: 'current',
          currentTrackId: trackId,
          queueTrackIds: q,
          historyTrackIds: hist.slice(0, 50),
          currentPosition: pos,
          updatedAt: Date.now(),
        })
        .catch(() => undefined);
    },
    []
  );

  // Android hardware/gesture back button & lifecycle persistence
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backPromise = CapApp.addListener('backButton', () => {
      if (activeVideoIdRef.current) {
        setActiveVideoId(null);
        return;
      }
      if (searchOpenRef.current) {
        setSearchOpen(false);
        return;
      }
      if (queueOpenRef.current) {
        setQueueOpen(false);
        return;
      }
      if (nowPlayingOpenRef.current) {
        if (previewThemeIdRef.current) {
          setPreviewThemeId(null);
        }
        setNowPlayingOpen(false);
        return;
      }
      if (activeSectionRef.current === 'library' && librarySubScreenRef.current !== 'hub') {
        setLibrarySubScreen('hub');
        return;
      }
      if (activeSectionRef.current !== 'home') {
        setActiveSection('home');
        return;
      }
      // Minimize rather than exiting so offline music continues cleanly
      CapApp.minimizeApp().catch(() => undefined);
    });

    const statePromise = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive && currentTrackIdRef.current) {
        persistPlaybackState(
          currentTrackIdRef.current,
          queueIdsRef.current,
          historyIdsRef.current,
          positionRef.current
        );
      }
    });

    return () => {
      backPromise.then((h) => h.remove()).catch(() => undefined);
      statePromise.then((h) => h.remove()).catch(() => undefined);
    };
  }, [persistPlaybackState]);

  const playTrackInternal = useCallback(
    async (trackId: string, customQueueIds?: string[], startPos = 0, autoPlay = true) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target || target.fileMissing) {
        notify('Audio file is unavailable on this device.');
        return;
      }

      const nextQueue = customQueueIds ?? (queueIdsRef.current.includes(trackId) ? queueIdsRef.current : [trackId, ...queueIdsRef.current]);
      const nextHistory = [trackId, ...historyIdsRef.current.filter((id) => id !== trackId)].slice(0, 50);

      setCurrentTrackId(trackId);
      setQueueIds(nextQueue);
      setHistoryIds(nextHistory);
      setPosition(startPos);
      setDuration(target.duration);

      // Update track stats
      const updatedTrack: Track = {
        ...target,
        playCount: autoPlay ? target.playCount + 1 : target.playCount,
        lastPlayedAt: autoPlay ? Date.now() : target.lastPlayedAt,
        lastPosition: startPos,
      };
      setTracks((prev) => prev.map((t) => (t.id === trackId ? updatedTrack : t)));
      xedoDb.saveTrack(updatedTrack).catch(() => undefined);

      persistPlaybackState(trackId, nextQueue, nextHistory, startPos);
      await audioEngine.loadTrack(updatedTrack, startPos, autoPlay);
    },
    [notify, persistPlaybackState]
  );

  const playNext = useCallback(
    async (manual = true) => {
      const q = queueIdsRef.current.filter((id) => {
        const t = tracksRef.current.find((x) => x.id === id);
        return t && !settingsRef.current.excludedFolders.includes(t.folder) && !t.fileMissing;
      });
      if (q.length === 0) return;

      const curId = currentTrackIdRef.current;
      const curIdx = curId ? q.indexOf(curId) : -1;

      if (!manual && settingsRef.current.repeatMode === 'one' && curId) {
        await playTrackInternal(curId, q, 0, true);
        return;
      }

      if (settingsRef.current.shuffle && q.length > 1) {
        const candidates = q.filter((id) => id !== curId);
        const randomId = candidates[Math.floor(Math.random() * candidates.length)];
        await playTrackInternal(randomId, q, 0, true);
        return;
      }

      const nextIdx = curIdx + 1;
      if (nextIdx < q.length) {
        await playTrackInternal(q[nextIdx], q, 0, true);
      } else if (settingsRef.current.repeatMode === 'all' || manual) {
        await playTrackInternal(q[0], q, 0, true);
      } else {
        audioEngine.pause();
      }
    },
    [playTrackInternal]
  );

  const playPrevious = useCallback(async () => {
    if (audioEngine.isPlaying() && position > 3) {
      audioEngine.seek(0);
      setPosition(0);
      return;
    }
    const q = queueIdsRef.current;
    if (q.length === 0) return;
    const curId = currentTrackIdRef.current;
    const curIdx = curId ? q.indexOf(curId) : 0;
    const prevIdx = curIdx > 0 ? curIdx - 1 : q.length - 1;
    await playTrackInternal(q[prevIdx], q, 0, true);
  }, [playTrackInternal, position]);

  // Initial DB load & audio engine hooks
  useEffect(() => {
    let mounted = true;
    (async () => {
      const data = await xedoDb.initializeIfEmpty();
      if (!mounted) return;

      setTracks(data.tracks);
      setVideos(data.videos);
      setPlaylists(data.playlists);
      setEqPresets(data.eqPresets);
      setSettings(data.settings);

      const validIds = new Set(data.tracks.map((t) => t.id));
      const cleanQueue = data.playbackState.queueTrackIds.filter((id) => validIds.has(id));
      const initialTrackId =
        data.settings.resumeLastSession && data.playbackState.currentTrackId && validIds.has(data.playbackState.currentTrackId)
          ? data.playbackState.currentTrackId
          : data.tracks[0]?.id ?? null;

      setQueueIds(cleanQueue.length > 0 ? cleanQueue : data.tracks.map((t) => t.id));
      setHistoryIds(data.playbackState.historyTrackIds.filter((id) => validIds.has(id)));
      setCurrentTrackId(initialTrackId);

      const initialTrack = data.tracks.find((t) => t.id === initialTrackId);
      if (initialTrack) {
        const resumePos = data.settings.resumeLastSession ? data.playbackState.currentPosition : 0;
        setPosition(resumePos);
        setDuration(initialTrack.duration);
        audioEngine.setPureAudioMode(data.settings.pureAudioMode);
        const preset =
          data.eqPresets.find((p) => p.id === data.settings.activeEqPresetId) ??
          data.eqPresets[0] ??
          BUILT_IN_EQ_PRESETS[0];
        audioEngine.setEqPreset(preset);
        await audioEngine.loadTrack(initialTrack, resumePos, false);
      }

      setReady(true);
    })();

    // Auto dismiss splash swiftly while allowing smooth fade
    const splashTimer = window.setTimeout(() => {
      setShowSplash(false);
    }, 1100);

    return () => {
      mounted = false;
      window.clearTimeout(splashTimer);
    };
  }, []);

  // Wire audio engine callbacks
  useEffect(() => {
    audioEngine.setCallbacks({
      onEnded: () => {
        if (sleepTimerRef.current.active && sleepTimerRef.current.mode === 'end-of-song') {
          setSleepTimer({
            active: false,
            mode: 'duration',
            endsAt: null,
            totalMinutes: 0,
            remainingSeconds: 0,
          });
          audioEngine.pause();
          notify('Sleep timer stopped playback after current song.');
          return;
        }
        if (settingsRef.current.autoplay || settingsRef.current.repeatMode !== 'off') {
          playNext(false);
        }
      },
      onTimeUpdate: (pos, dur) => {
        setPosition(pos);
        if (dur > 0) setDuration(dur);
        const now = Date.now();
        if (now - lastSavedPosTimeRef.current > 2000 && currentTrackIdRef.current) {
          lastSavedPosTimeRef.current = now;
          persistPlaybackState(
            currentTrackIdRef.current,
            queueIdsRef.current,
            historyIdsRef.current,
            pos
          );
        }
      },
      onPlayStateChange: (playing) => {
        setIsPlaying(playing);
      },
      onError: (msg) => {
        notify(msg);
      },
    });

    audioEngine.configureMediaSessionHandlers({
      onPlay: () => audioEngine.play(),
      onPause: () => audioEngine.pause(),
      onNext: () => playNext(true),
      onPrevious: () => playPrevious(),
      onSeekTo: (sec) => {
        audioEngine.seek(sec);
        setPosition(sec);
      },
    });
  }, [notify, persistPlaybackState, playNext, playPrevious]);

  // Sleep Timer countdown tick
  useEffect(() => {
    if (!sleepTimer.active || sleepTimer.mode !== 'duration' || !sleepTimer.endsAt) return;
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((sleepTimer.endsAt! - Date.now()) / 1000));
      if (remaining <= 0) {
        window.clearInterval(interval);
        setSleepTimer({
          active: false,
          mode: 'duration',
          endsAt: null,
          totalMinutes: 0,
          remainingSeconds: 0,
        });
        audioEngine.fadeOutAndPause(1.2);
        notify('Sleep timer completed. Playback paused smoothly.');
      } else {
        setSleepTimer((prev) => ({ ...prev, remainingSeconds: remaining }));
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [sleepTimer.active, sleepTimer.mode, sleepTimer.endsAt, notify]);

  const togglePlayPause = useCallback(async () => {
    if (!currentTrackIdRef.current && tracksRef.current.length > 0) {
      await playTrackInternal(tracksRef.current[0].id);
      return;
    }
    if (audioEngine.isPlaying()) {
      audioEngine.pause();
    } else {
      await audioEngine.play();
    }
  }, [playTrackInternal]);

  const seekTo = useCallback((seconds: number) => {
    audioEngine.seek(seconds);
    setPosition(seconds);
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      xedoDb.saveSettings(next).catch(() => undefined);
      return next;
    });
  }, []);

  const togglePureAudioMode = useCallback(
    (force?: boolean) => {
      const next = typeof force === 'boolean' ? force : !settingsRef.current.pureAudioMode;
      updateSettings({ pureAudioMode: next });
      notify(next ? 'Pure Audio Mode enabled — DSP bypassed' : 'Pure Audio Mode off — Custom EQ active');
    },
    [notify, updateSettings]
  );

  const toggleShuffle = useCallback(() => {
    const next = !settingsRef.current.shuffle;
    updateSettings({ shuffle: next });
  }, [updateSettings]);

  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const idx = order.indexOf(settingsRef.current.repeatMode);
    const next = order[(idx + 1) % order.length];
    updateSettings({ repeatMode: next });
  }, [updateSettings]);

  const toggleFavorite = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const updated = { ...t, isFavorite: !t.isFavorite };
        xedoDb.saveTrack(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const setMultipleFavorites = useCallback((trackIds: string[], favorite: boolean) => {
    const idSet = new Set(trackIds);
    setTracks((prev) =>
      prev.map((t) => {
        if (!idSet.has(t.id)) return t;
        const updated = { ...t, isFavorite: favorite };
        xedoDb.saveTrack(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const playNextInQueue = useCallback(
    (trackId: string) => {
      setQueueIds((prev) => {
        const filtered = prev.filter((id) => id !== trackId);
        const curIdx = currentTrackIdRef.current ? filtered.indexOf(currentTrackIdRef.current) : -1;
        const next = [...filtered];
        next.splice(curIdx + 1, 0, trackId);
        persistPlaybackState(currentTrackIdRef.current, next, historyIdsRef.current, position);
        return next;
      });
      notify('Added to Play Next');
    },
    [notify, persistPlaybackState, position]
  );

  const addToQueue = useCallback(
    (trackIds: string[]) => {
      setQueueIds((prev) => {
        const existing = new Set(prev);
        const additions = trackIds.filter((id) => !existing.has(id));
        const next = [...prev, ...additions];
        persistPlaybackState(currentTrackIdRef.current, next, historyIdsRef.current, position);
        return next;
      });
      notify(`Added ${trackIds.length} track${trackIds.length > 1 ? 's' : ''} to queue`);
    },
    [notify, persistPlaybackState, position]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueueIds((prev) => {
        const next = prev.filter((_, i) => i !== index);
        persistPlaybackState(currentTrackIdRef.current, next, historyIdsRef.current, position);
        return next;
      });
    },
    [persistPlaybackState, position]
  );

  const reorderQueue = useCallback(
    (fromIdx: number, toIdx: number) => {
      setQueueIds((prev) => {
        if (toIdx < 0 || toIdx >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        persistPlaybackState(currentTrackIdRef.current, next, historyIdsRef.current, position);
        return next;
      });
    },
    [persistPlaybackState, position]
  );

  const clearQueue = useCallback(() => {
    const keep = currentTrackIdRef.current ? [currentTrackIdRef.current] : [];
    setQueueIds(keep);
    persistPlaybackState(currentTrackIdRef.current, keep, historyIdsRef.current, position);
    notify('Up Next queue cleared');
  }, [notify, persistPlaybackState, position]);

  const selectEqPreset = useCallback(
    (presetId: string) => {
      updateSettings({ activeEqPresetId: presetId });
    },
    [updateSettings]
  );

  const updateActiveEqValues = useCallback(
    (patch: Partial<Omit<EqualizerPreset, 'id' | 'name' | 'isBuiltIn'>>) => {
      setEqPresets((prev) => {
        const current = prev.find((p) => p.id === settingsRef.current.activeEqPresetId) ?? prev[0];
        if (!current) return prev;
        if (current.isBuiltIn) {
          // Fork into a live custom profile automatically so built-ins remain intact
          const customId = 'custom-live';
          const existingCustom = prev.find((p) => p.id === customId);
          const updatedCustom: EqualizerPreset = {
            ...(existingCustom ?? current),
            ...patch,
            id: customId,
            name: 'Custom Live',
            isBuiltIn: false,
          };
          xedoDb.saveEqPreset(updatedCustom).catch(() => undefined);
          updateSettings({ activeEqPresetId: customId });
          return existingCustom
            ? prev.map((p) => (p.id === customId ? updatedCustom : p))
            : [...prev, updatedCustom];
        } else {
          const updated = { ...current, ...patch };
          xedoDb.saveEqPreset(updated).catch(() => undefined);
          return prev.map((p) => (p.id === current.id ? updated : p));
        }
      });
    },
    [updateSettings]
  );

  const saveCustomEqPreset = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newPreset: EqualizerPreset = {
        ...activePreset,
        id: `eq-${Date.now()}`,
        name: trimmed,
        isBuiltIn: false,
      };
      setEqPresets((prev) => [...prev, newPreset]);
      xedoDb.saveEqPreset(newPreset).catch(() => undefined);
      updateSettings({ activeEqPresetId: newPreset.id });
      notify(`Saved EQ preset "${trimmed}"`);
    },
    [activePreset, notify, updateSettings]
  );

  const deleteCustomEqPreset = useCallback(
    (id: string) => {
      setEqPresets((prev) => prev.filter((p) => p.id !== id || p.isBuiltIn));
      xedoDb.deleteEqPreset(id).catch(() => undefined);
      if (settingsRef.current.activeEqPresetId === id) {
        updateSettings({ activeEqPresetId: 'flat' });
      }
    },
    [updateSettings]
  );

  const startSleepTimer = useCallback(
    (minutes: number) => {
      if (minutes <= 0) return;
      const endsAt = Date.now() + minutes * 60 * 1000;
      setSleepTimer({
        active: true,
        mode: 'duration',
        endsAt,
        totalMinutes: minutes,
        remainingSeconds: minutes * 60,
      });
      notify(`Sleep timer set for ${minutes} min`);
    },
    [notify]
  );

  const startSleepAfterCurrentSong = useCallback(() => {
    setSleepTimer({
      active: true,
      mode: 'end-of-song',
      endsAt: null,
      totalMinutes: 0,
      remainingSeconds: 0,
    });
    notify('Playback will stop after the current song');
  }, [notify]);

  const cancelSleepTimer = useCallback(() => {
    setSleepTimer({
      active: false,
      mode: 'duration',
      endsAt: null,
      totalMinutes: 0,
      remainingSeconds: 0,
    });
    notify('Sleep timer cancelled');
  }, [notify]);

  const createPlaylist = useCallback(
    (name: string, description = '', initialTrackIds: string[] = []) => {
      const playlist: Playlist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled Playlist',
        description: description.trim(),
        trackIds: initialTrackIds,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setPlaylists((prev) => [playlist, ...prev]);
      xedoDb.savePlaylist(playlist).catch(() => undefined);
      notify(`Playlist "${playlist.name}" created`);
      return playlist;
    },
    [notify]
  );

  const renamePlaylist = useCallback((id: string, name: string, description?: string) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = {
          ...p,
          name: name.trim() || p.name,
          description: description !== undefined ? description : p.description,
          updatedAt: Date.now(),
        };
        xedoDb.savePlaylist(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      xedoDb.deletePlaylist(id).catch(() => undefined);
      notify('Playlist deleted');
    },
    [notify]
  );

  const addTracksToPlaylist = useCallback(
    (playlistId: string, trackIds: string[]) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          const updated = {
            ...p,
            trackIds: [...p.trackIds, ...trackIds],
            updatedAt: Date.now(),
          };
          xedoDb.savePlaylist(updated).catch(() => undefined);
          return updated;
        })
      );
      notify(`Added ${trackIds.length} track${trackIds.length > 1 ? 's' : ''} to playlist`);
    },
    [notify]
  );

  const removeTrackFromPlaylist = useCallback((playlistId: string, index: number) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const nextIds = p.trackIds.filter((_, i) => i !== index);
        const updated = { ...p, trackIds: nextIds, updatedAt: Date.now() };
        xedoDb.savePlaylist(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const reorderPlaylistTrack = useCallback((playlistId: string, fromIdx: number, toIdx: number) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId || toIdx < 0 || toIdx >= p.trackIds.length) return p;
        const nextIds = [...p.trackIds];
        const [moved] = nextIds.splice(fromIdx, 1);
        nextIds.splice(toIdx, 0, moved);
        const updated = { ...p, trackIds: nextIds, updatedAt: Date.now() };
        xedoDb.savePlaylist(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const setPlaylistArtwork = useCallback((playlistId: string, artworkDataUrl: string) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const updated = { ...p, customArtwork: artworkDataUrl, updatedAt: Date.now() };
        xedoDb.savePlaylist(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const playPlaylist = useCallback(
    async (playlistId: string, shuffle = false) => {
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl || pl.trackIds.length === 0) {
        notify('Playlist is empty');
        return;
      }
      const validIds = pl.trackIds.filter((id) => tracksRef.current.some((t) => t.id === id && !t.fileMissing));
      if (validIds.length === 0) {
        notify('No playable tracks in this playlist');
        return;
      }
      if (shuffle) {
        updateSettings({ shuffle: true });
        const startId = validIds[Math.floor(Math.random() * validIds.length)];
        await playTrackInternal(startId, validIds, 0, true);
      } else {
        await playTrackInternal(validIds[0], validIds, 0, true);
      }
    },
    [notify, playTrackInternal, playlists, updateSettings]
  );

  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files);
      const newTracks: Track[] = [];
      const newVideos: VideoItem[] = [];
      let duplicateCount = 0;
      let quotaExceeded = false;

      // Request persistent browser storage so imported media is protected from eviction
      await xedoDb.requestPersistentStorage().catch(() => false);

      const existingTracks = [...tracksRef.current];
      const existingVideos = [...videosRef.current];

      for (const file of arr) {
        if (isSupportedAudioFile(file)) {
          const isFileDuplicate = existingTracks.some(
            (t) =>
              t.sourceType === 'imported' &&
              t.fileName === file.name &&
              t.fileSize === file.size
          );
          if (isFileDuplicate) {
            duplicateCount++;
            continue;
          }

          const track = await importAudioFile(file);
          const isMetaDuplicate = existingTracks.some(
            (t) =>
              t.sourceType === 'imported' &&
              t.title.toLowerCase() === track.title.toLowerCase() &&
              t.artist.toLowerCase() === track.artist.toLowerCase() &&
              Math.abs(t.duration - track.duration) < 1.5
          );
          if (isMetaDuplicate) {
            duplicateCount++;
            continue;
          }

          try {
            await xedoDb.saveTrack(track);
            newTracks.push(track);
            existingTracks.push(track);
          } catch (err) {
            if (err instanceof DOMException && err.name === 'QuotaExceededError') {
              quotaExceeded = true;
              break;
            }
            throw err;
          }
        } else if (isSupportedVideoFile(file)) {
          const isVideoDuplicate = existingVideos.some(
            (v) =>
              v.sourceType === 'imported' &&
              v.fileName === file.name &&
              v.fileSize === file.size
          );
          if (isVideoDuplicate) {
            duplicateCount++;
            continue;
          }

          const video = await importVideoFile(file);
          try {
            await xedoDb.saveVideo(video);
            newVideos.push(video);
            existingVideos.push(video);
          } catch (err) {
            if (err instanceof DOMException && err.name === 'QuotaExceededError') {
              quotaExceeded = true;
              break;
            }
            throw err;
          }
        }
      }

      if (newTracks.length > 0) {
        setTracks((prev) => [...newTracks, ...prev]);
        setQueueIds((prev) => [...prev, ...newTracks.map((t) => t.id)]);
      }
      if (newVideos.length > 0) {
        setVideos((prev) => [...newVideos, ...prev]);
      }

      if (quotaExceeded) {
        notify('Device storage quota reached. Free space or remove large files.');
      } else if (newTracks.length > 0 || newVideos.length > 0) {
        const dupNote = duplicateCount > 0 ? ` (${duplicateCount} duplicate${duplicateCount === 1 ? '' : 's'} skipped)` : '';
        notify(
          `Imported ${newTracks.length} audio · ${newVideos.length} video${dupNote}`
        );
      } else if (duplicateCount > 0) {
        notify(`Skipped ${duplicateCount} duplicate file${duplicateCount === 1 ? '' : 's'} already in library.`);
      } else {
        notify('No supported audio or video files selected.');
      }

      return { audioCount: newTracks.length, videoCount: newVideos.length };
    },
    [notify]
  );

  const rescanMedia = useCallback(async () => {
    const data = await xedoDb.initializeIfEmpty();
    setTracks(data.tracks);
    setVideos(data.videos);
    notify(`Library verified: ${data.tracks.length} tracks · ${data.videos.length} videos`);
  }, [notify]);

  const removeTrack = useCallback(
    async (trackId: string) => {
      await xedoDb.deleteTrack(trackId);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      notify('Removed track from library');
    },
    [notify]
  );

  const removeVideo = useCallback(
    async (videoId: string) => {
      await xedoDb.deleteVideo(videoId);
      setVideos((prev) => prev.filter((v) => v.id !== videoId));
      if (activeVideoId === videoId) setActiveVideoId(null);
      notify('Removed video from library');
    },
    [activeVideoId, notify]
  );

  const saveVideoProgress = useCallback((videoId: string, pos: number) => {
    setVideos((prev) =>
      prev.map((v) => {
        if (v.id !== videoId) return v;
        const updated = { ...v, lastPosition: pos, lastWatchedAt: Date.now() };
        xedoDb.saveVideo(updated).catch(() => undefined);
        return updated;
      })
    );
  }, []);

  const openVideoPlayer = useCallback((videoId: string) => {
    // Pause background music cleanly when opening video playback
    if (audioEngine.isPlaying()) {
      audioEngine.pause();
    }
    setActiveVideoId(videoId);
  }, []);

  const closeVideoPlayer = useCallback(() => {
    setActiveVideoId(null);
  }, []);

  const dismissSplash = useCallback(() => setShowSplash(false), []);

  const handleSetNowPlayingOpen = useCallback((open: boolean) => {
    setNowPlayingOpen(open);
    if (!open) {
      setPreviewThemeId(null);
    }
  }, []);

  const startThemePreview = useCallback(async (id: PlayerThemeId) => {
    if (!currentTrackIdRef.current && tracksRef.current.length > 0) {
      const firstTrack = tracksRef.current[0];
      setCurrentTrackId(firstTrack.id);
      setDuration(firstTrack.duration);
      await audioEngine.loadTrack(firstTrack, 0, false);
    }
    setPreviewThemeId(id);
    setResolvedTheme(resolvePlayerTheme(id, DEFAULT_THEME_CUSTOMIZATION));
    setNowPlayingOpen(true);
  }, []);

  const cancelThemePreview = useCallback(() => {
    setPreviewThemeId(null);
    setResolvedTheme(
      resolvePlayerTheme(
        settingsRef.current.activeThemeId || 'liquid-glass',
        settingsRef.current.themeCustomization
      )
    );
    setNowPlayingOpen(false);
  }, []);

  const applyTheme = useCallback(
    (id: PlayerThemeId) => {
      const bp = getThemeBlueprint(id);
      const nextCustomization = { ...DEFAULT_THEME_CUSTOMIZATION };
      updateSettings({
        activeThemeId: id,
        themeCustomization: nextCustomization,
      });
      setPreviewThemeId(null);
      setResolvedTheme(resolvePlayerTheme(id, nextCustomization));
      notify(`Applied ${bp.name} theme`);
    },
    [notify, updateSettings]
  );

  const updateThemeCustomization = useCallback(
    (patch: Partial<ThemeCustomization>) => {
      const nextCustomization = {
        ...settingsRef.current.themeCustomization,
        ...patch,
      };
      updateSettings({
        themeCustomization: nextCustomization,
      });
      setResolvedTheme(
        resolvePlayerTheme(
          settingsRef.current.activeThemeId || 'liquid-glass',
          nextCustomization
        )
      );
    },
    [updateSettings]
  );

  const resetThemeCustomization = useCallback(() => {
    const activeId = settingsRef.current.activeThemeId || 'liquid-glass';
    const bp = getThemeBlueprint(activeId);
    const nextCustomization = { ...DEFAULT_THEME_CUSTOMIZATION };
    updateSettings({
      themeCustomization: nextCustomization,
    });
    setResolvedTheme(resolvePlayerTheme(activeId, nextCustomization));
    notify(`Reset ${bp.name} customizations to default`);
  }, [notify, updateSettings]);

  const resetAllThemeDefaults = useCallback(() => {
    const nextCustomization = { ...DEFAULT_THEME_CUSTOMIZATION };
    updateSettings({
      activeThemeId: 'liquid-glass',
      themeCustomization: nextCustomization,
    });
    setPreviewThemeId(null);
    setResolvedTheme(resolvePlayerTheme('liquid-glass', nextCustomization));
    notify('Restored default Liquid Glass theme');
  }, [notify, updateSettings]);

  const resetOnboarding = useCallback(() => {
    updateSettings({ onboardingCompleted: false, permissionsGranted: false });
  }, [updateSettings]);

  const visibleTracks = useMemo(
    () => tracks.filter((t) => !settings.excludedFolders.includes(t.folder)),
    [tracks, settings.excludedFolders]
  );

  const value: XedoContextValue = {
    ready,
    showSplash,
    dismissSplash,
    tracks: visibleTracks,
    videos,
    playlists,
    eqPresets,
    activePreset,
    settings,
    activeSection,
    setActiveSection,
    musicTab,
    setMusicTab,
    librarySubScreen,
    setLibrarySubScreen,
    nowPlayingOpen,
    setNowPlayingOpen: handleSetNowPlayingOpen,
    queueOpen,
    setQueueOpen,
    searchOpen,
    setSearchOpen,
    activeVideoId,
    openVideoPlayer,
    closeVideoPlayer,
    currentTrack,
    queueIds,
    historyIds,
    isPlaying,
    position,
    duration,
    toastMessage,
    notify,
    playTrack: (id, q, pos) => playTrackInternal(id, q, pos, true),
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    playNextInQueue,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    toggleShuffle,
    cycleRepeat,
    toggleFavorite,
    setMultipleFavorites,
    togglePureAudioMode,
    selectEqPreset,
    updateActiveEqValues,
    saveCustomEqPreset,
    deleteCustomEqPreset,
    sleepTimer,
    startSleepTimer,
    startSleepAfterCurrentSong,
    cancelSleepTimer,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addTracksToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    setPlaylistArtwork,
    playPlaylist,
    importFiles,
    rescanMedia,
    removeTrack,
    removeVideo,
    saveVideoProgress,
    updateSettings,
    resetOnboarding,
    mainContainerRef,
    resolvedTheme,
    previewThemeId,
    startThemePreview,
    cancelThemePreview,
    applyTheme,
    updateThemeCustomization,
    resetThemeCustomization,
    resetAllThemeDefaults,
  };

  return <XedoContext.Provider value={value}>{children}</XedoContext.Provider>;
};

export function useXedo() {
  const ctx = useContext(XedoContext);
  if (!ctx) throw new Error('useXedo must be used within XedoProvider');
  return ctx;
}
