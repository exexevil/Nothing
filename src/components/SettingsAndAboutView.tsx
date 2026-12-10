import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
  FolderOpen,
  HardDrive,
  Info,
  ListMusic,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sun,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useXedo } from '../context/XedoContext';
import { SEED_ARTWORK, xedoDb } from '../db/xedoDb';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePWAUpdate } from '../hooks/usePWAUpdate';
import { AppLanguage, RepeatMode, SortField } from '../types/media';
import { formatBytes } from '../utils/formatters';
import { PWAInstallButton } from './BrandMark';
import { CppEnginePanel } from './CppEnginePanel';
import { ThemeGallery } from './ThemeGallery';

export const LibraryHubView: React.FC = () => {
  const {
    playlists,
    tracks,
    settings,
    resolvedTheme,
    sleepTimer,
    setLibrarySubScreen,
    importFiles,
  } = useXedo();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cards = [
    {
      id: 'playlists' as const,
      title: 'Playlists',
      meta: `${playlists.length} saved · Reorder & custom art`,
      icon: ListMusic,
    },
    {
      id: 'pure-audio' as const,
      title: 'Pure Audio Mode',
      meta: settings.pureAudioMode ? 'Active · DSP filters bypassed' : 'Off · Custom DSP active',
      icon: ShieldCheck,
    },
    {
      id: 'equalizer' as const,
      title: 'Equalizer & Tone',
      meta: '10-Band EQ · Bass & Treble · Presets',
      icon: Sliders,
    },
    {
      id: 'sleep-timer' as const,
      title: 'Sleep Timer',
      meta: sleepTimer.active ? 'Countdown running' : 'Auto-pause after duration or track',
      icon: Moon,
    },
    {
      id: 'settings' as const,
      title: 'Player Themes & Settings',
      meta: `${resolvedTheme.name} · 8 Themes · Library`,
      icon: Palette,
    },
    {
      id: 'about' as const,
      title: 'About XE DO',
      meta: 'Version 1.0.0 · Offline Audio Architecture',
      icon: Info,
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#0F0F16] dark:text-white">
            Library & Audio Tools
          </h1>
          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
            {tracks.length} local tracks · {playlists.length} playlists · 100% offline storage
          </p>
        </div>

        <div>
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
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2.5 text-sm font-semibold text-[var(--xedo-cta-text)] min-h-[44px]"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Import Local Media</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setLibrarySubScreen(card.id)}
              className="xedo-themed-surface group flex items-start justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 hover:border-[var(--xedo-accent-border)] text-left transition-colors"
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-[var(--xedo-accent-soft)] text-[var(--xedo-accent-fg)] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#0F0F16] dark:text-white font-display">
                    {card.title}
                  </h2>
                  <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">{card.meta}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#52525E] dark:text-[#A1A1AA] group-hover:text-[var(--xedo-accent-fg)] mt-1" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const {
    settings,
    updateSettings,
    togglePureAudioMode,
    rescanMedia,
    importFiles,
    tracks,
    setLibrarySubScreen,
    resetOnboarding,
    notify,
  } = useXedo();

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [storageStatus, setStorageStatus] = useState<{
    supported: boolean;
    persisted: boolean;
    usageBytes: number;
    quotaBytes: number;
  } | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const isNativeAndroid = Capacitor.isNativePlatform();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { needRefresh, swActive, applyUpdate, checkForUpdates } = usePWAUpdate();

  const refreshStorageStatus = async () => {
    const status = await xedoDb.getStorageStatus();
    setStorageStatus(status);
  };

  useEffect(() => {
    void refreshStorageStatus();
  }, [tracks.length]);

  const knownFolders = useMemo(() => {
    const set = new Set<string>(['/Music/Studio Masters', '/Music/Nordic Acoustic', '/Music/Electronic', '/Imported Music']);
    tracks.forEach((t) => set.add(t.folder));
    settings.excludedFolders.forEach((f) => set.add(f));
    return Array.from(set);
  }, [tracks, settings.excludedFolders]);

  const toggleExcludedFolder = (folder: string) => {
    const exists = settings.excludedFolders.includes(folder);
    const next = exists
      ? settings.excludedFolders.filter((f) => f !== folder)
      : [...settings.excludedFolders, folder];
    updateSettings({ excludedFolders: next });
    notify(exists ? `Included ${folder}` : `Excluded ${folder}`);
  };

  const handleProtectStorage = async () => {
    const granted = await xedoDb.requestPersistentStorage();
    await refreshStorageStatus();
    notify(
      granted
        ? 'Persistent offline storage enabled for XE DO'
        : 'Browser kept standard storage mode (persistent grant varies by browser)'
    );
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const ok = await checkForUpdates();
    setCheckingUpdate(false);
    notify(ok ? 'Checked for app updates' : 'Offline or service worker unavailable');
  };

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Library"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1F1F5] dark:bg-[#191922] flex items-center justify-center text-[#0F0F16] dark:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold font-display text-[#0F0F16] dark:text-white">Settings</h1>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Appearance, audio path, library & privacy</p>
          </div>
        </div>
        <PWAInstallButton compact />
      </div>

      {/* Appearance */}
      <section className="xedo-themed-surface rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
          <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA]">Appearance</h2>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Theme Mode</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Switch between Dark and Daylight Light mode</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F1F5] dark:bg-[#111118]">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                settings.theme === 'dark'
                  ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                  : 'text-[#52525E] dark:text-[#A1A1AA]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                settings.theme === 'light'
                  ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                  : 'text-[#52525E] dark:text-[#A1A1AA]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Dynamic Album Artwork Colors</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Blend cover art aura into supported themes</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.dynamicAlbumColors}
            onClick={() => updateSettings({ dynamicAlbumColors: !settings.dynamicAlbumColors })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold min-h-[38px] ${
              settings.dynamicAlbumColors
                ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            {settings.dynamicAlbumColors ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* Dedicated 8-Theme Gallery & Customization Studio */}
      <ThemeGallery />

      {/* Audio & Playback */}
      <section className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA]">Audio & Playback</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Pure Audio Mode</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Bypass all EQ, bass boost, reverb, and speed changes</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.pureAudioMode}
            onClick={() => togglePureAudioMode()}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold min-h-[38px] ${
              settings.pureAudioMode
                ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            {settings.pureAudioMode ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Equalizer & Tone Presets</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">10-band EQ, bass boost, treble, and playback speed</p>
          </div>
          <button
            type="button"
            onClick={() => setLibrarySubScreen('equalizer')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--xedo-accent-fg)] min-h-[38px]"
          >
            <span>Configure</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Autoplay Next Track</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Continue playing through queue automatically</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoplay}
            onClick={() => updateSettings({ autoplay: !settings.autoplay })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold min-h-[38px] ${
              settings.autoplay ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]' : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            {settings.autoplay ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Resume Last Session</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Restore last track and playback position on launch</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.resumeLastSession}
            onClick={() => updateSettings({ resumeLastSession: !settings.resumeLastSession })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold min-h-[38px] ${
              settings.resumeLastSession ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]' : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            {settings.resumeLastSession ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Repeat Mode</p>
          </div>
          <select
            aria-label="Repeat Mode"
            value={settings.repeatMode}
            onChange={(e) => updateSettings({ repeatMode: e.target.value as RepeatMode })}
            className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-[#0F0F16] dark:text-white"
          >
            <option value="off">Off</option>
            <option value="all">Repeat All</option>
            <option value="one">Repeat One</option>
          </select>
        </div>
      </section>

      {/* Library & Folders */}
      <section className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA]">Library Management</h2>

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
        <input
          ref={folderInputRef}
          type="file"
          multiple
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) importFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)] px-4 py-2 text-xs font-semibold min-h-[42px]"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Import Music / Video</span>
          </button>
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white px-4 py-2 text-xs font-medium min-h-[42px]"
          >
            <HardDrive className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
            <span>Scan Local Folder</span>
          </button>
          <button
            type="button"
            onClick={rescanMedia}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white px-4 py-2 text-xs font-medium min-h-[42px]"
          >
            <RefreshCw className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
            <span>Rescan Media</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Default Track Sort</p>
          <select
            aria-label="Default Sort"
            value={settings.defaultSort}
            onChange={(e) => updateSettings({ defaultSort: e.target.value as SortField })}
            className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-[#0F0F16] dark:text-white"
          >
            <option value="title">Title</option>
            <option value="artist">Artist</option>
            <option value="album">Album</option>
            <option value="duration">Duration</option>
          </select>
        </div>

        <div className="pt-2 border-t border-black/6 dark:border-white/6 space-y-2">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Excluded Folders</p>
          <div className="space-y-1.5">
            {knownFolders.map((folder) => {
              const excluded = settings.excludedFolders.includes(folder);
              return (
                <div key={folder} className="flex items-center justify-between text-xs py-1">
                  <span className="font-mono text-[#52525E] dark:text-[#A1A1AA] truncate">{folder}</span>
                  <button
                    type="button"
                    onClick={() => toggleExcludedFolder(folder)}
                    className={`px-3 py-1 rounded-lg font-medium ${
                      excluded
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#0F0F16] dark:text-white'
                    }`}
                  >
                    {excluded ? 'Excluded' : 'Included'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* App Installation, Offline Storage & PWA */}
      <section className="xedo-themed-surface rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
          <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA]">
            Install App &amp; Offline Storage
          </h2>
        </div>

        {/* Install Status & Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">
              {isNativeAndroid
                ? 'Installed (Native Android App)'
                : isInstalled
                ? 'Installed (Standalone Mode)'
                : isInstallable
                ? 'Ready to Install on This Device'
                : isIOS
                ? 'Install on iPhone / iPad via Safari'
                : 'Install XE DO App'}
            </p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
              {isNativeAndroid
                ? 'Running natively via Capacitor Android with bundled offline assets and NDK C++20 DSP.'
                : isInstalled
                ? 'Running in standalone PWA window with offline app shell caching.'
                : isInstallable
                ? 'Install XE DO to your home screen or app drawer for full offline access.'
                : isIOS
                ? 'Safari on iOS requires manual Add to Home Screen.'
                : 'Use your browser’s Install App menu on Android, desktop Chrome, or Edge.'}
            </p>
          </div>

          {isNativeAndroid || isInstalled ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 text-emerald-500 px-3.5 py-2 text-xs font-semibold shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isNativeAndroid ? 'Android Native' : 'Installed'}</span>
            </span>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] text-[var(--xedo-cta-text)] px-4 py-2 text-xs font-semibold min-h-[42px] shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Install XE DO</span>
            </button>
          ) : null}
        </div>

        {!isNativeAndroid && !isInstalled && isIOS && (
          <ol className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/6 dark:border-white/6 p-3.5 text-xs text-[#52525E] dark:text-[#A1A1AA] space-y-1.5 list-decimal list-inside">
            <li>Open XE DO in Safari</li>
            <li>Tap the Share button</li>
            <li>Select Add to Home Screen</li>
            <li>Tap Add</li>
          </ol>
        )}

        {/* Offline Storage Persistence & Estimate */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-black/6 dark:border-white/6">
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">
              IndexedDB Offline Media Storage
            </p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
              {storageStatus?.supported
                ? `${storageStatus.persisted ? 'Persisted (protected from auto-cleanup)' : 'Standard browser storage'} · ${formatBytes(storageStatus.usageBytes)} used${
                    storageStatus.quotaBytes > 0 ? ` of ${formatBytes(storageStatus.quotaBytes)}` : ''
                  }`
                : 'Local IndexedDB active for imported audio & video blobs'}
            </p>
          </div>
          {storageStatus?.supported && !storageStatus.persisted && (
            <button
              type="button"
              onClick={() => void handleProtectStorage()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white px-3.5 py-2 text-xs font-medium min-h-[40px] shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
              <span>Protect Offline Storage</span>
            </button>
          )}
        </div>

        {/* Service Worker & App Updates (Web/PWA builds) */}
        {!isNativeAndroid && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-black/6 dark:border-white/6">
            <div>
              <p className="text-sm font-medium text-[#0F0F16] dark:text-white">
                Offline App Shell &amp; Updates
              </p>
              <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
                {needRefresh
                  ? 'A newer version of XE DO is ready to apply.'
                  : swActive
                  ? 'Service Worker active · App shell cached for offline launch.'
                  : 'Service Worker active in production HTTPS builds.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {needRefresh && (
                <button
                  type="button"
                  onClick={() => void applyUpdate()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)] px-3.5 py-2 text-xs font-semibold min-h-[40px]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Apply Update</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleCheckUpdate()}
                disabled={checkingUpdate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white px-3.5 py-2 text-xs font-medium min-h-[40px] disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[var(--xedo-accent-fg)] ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>{checkingUpdate ? 'Checking…' : 'Check for Updates'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Honest Platform Notes */}
        <div className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/6 dark:border-white/6 p-3.5 text-xs text-[#52525E] dark:text-[#A1A1AA] space-y-1">
          <p className="font-medium text-[#0F0F16] dark:text-white">
            Background Playback &amp; Android Notes
          </p>
          <p>
            Lock-screen Media Session controls work in supported Android WebView/Chrome contexts. OS battery-saver modes may restrict background WebView audio unless unrestricted battery usage is allowed.
          </p>
          {!isNativeAndroid && (
            <p>
              When packaging with PWABuilder for Google Play, host your signing key fingerprint at{' '}
              <span className="font-mono text-[#0F0F16] dark:text-white">/.well-known/assetlinks.json</span>.
            </p>
          )}
        </div>
      </section>

      {/* Other: Language, Permissions, Privacy, About */}
      <section className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA]">System & Privacy</h2>

        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Language</p>
          <select
            aria-label="Language"
            value={settings.language}
            onChange={(e) => updateSettings({ language: e.target.value as AppLanguage })}
            className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-[#0F0F16] dark:text-white"
          >
            <option value="en">English</option>
            <option value="ja">日本語</option>
            <option value="de">Deutsch</option>
            <option value="es">Español</option>
          </select>
        </div>

        <button
          type="button"
          onClick={resetOnboarding}
          className="w-full flex items-center justify-between pt-3 border-t border-black/6 dark:border-white/6 text-left min-h-[44px]"
        >
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Permissions & Onboarding</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Review local storage permissions and setup</p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
        </button>

        <button
          type="button"
          onClick={() => setShowPrivacyModal(true)}
          className="w-full flex items-center justify-between pt-3 border-t border-black/6 dark:border-white/6 text-left min-h-[44px]"
        >
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">Privacy Policy</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">100% offline, zero telemetry, no uploads</p>
          </div>
          <Shield className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
        </button>

        <button
          type="button"
          onClick={() => setLibrarySubScreen('about')}
          className="w-full flex items-center justify-between pt-3 border-t border-black/6 dark:border-white/6 text-left min-h-[44px]"
        >
          <div>
            <p className="text-sm font-medium text-[#0F0F16] dark:text-white">About XE DO</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Version 1.0.0</p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#A1A1AA]" />
        </button>
      </section>

      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 p-6 space-y-3 shadow-2xl">
            <h3 className="text-lg font-bold font-display text-[#0F0F16] dark:text-white">XE DO Privacy Commitment</h3>
            <p className="text-sm text-[#52525E] dark:text-[#A1A1AA] leading-relaxed">
              XE DO operates entirely offline. Your music files, videos, playlists, equalizer profiles, and playback history are stored strictly inside your device&apos;s local database. XE DO requires no account, collects no analytics, and never uploads personal media.
            </p>
            <button
              type="button"
              onClick={() => setShowPrivacyModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)] text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const AboutView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  return (
    <div className="space-y-6 pb-8 max-w-2xl">
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Library"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1F1F5] dark:bg-[#191922] flex items-center justify-center text-[#0F0F16] dark:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold font-display text-[#0F0F16] dark:text-white">About XE DO</h1>
          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">Version 1.0.0</p>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-6 space-y-5">
        <div className="flex items-center gap-4">
          <img
            src={SEED_ARTWORK.appIcon}
            alt="XE DO App Icon"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover border border-white/10"
          />
          <div>
            <h2 className="text-xl font-bold font-display text-[#0F0F16] dark:text-white">XE DO</h2>
            <p className="text-sm text-[var(--xedo-accent-fg)] font-medium">Your Music. Your World.</p>
          </div>
        </div>

        <p className="text-sm text-[#52525E] dark:text-[#A1A1AA] leading-relaxed">
          XE DO is engineered for listeners who own their music and demand pure, distraction-free offline playback. With Pure Audio Mode enabled by default, all optional equalizer, bass boost, reverb, and spatial stages are cleanly bypassed in the signal graph.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-t border-black/8 dark:border-white/8 pt-4">
          <div>
            <p className="text-[#52525E] dark:text-[#A1A1AA]">Supported Audio</p>
            <p className="font-mono font-medium text-[#0F0F16] dark:text-white mt-0.5">
              MP3 · WAV · FLAC · AAC · M4A · OGG · OPUS
            </p>
          </div>
          <div>
            <p className="text-[#52525E] dark:text-[#A1A1AA]">Supported Video</p>
            <p className="font-mono font-medium text-[#0F0F16] dark:text-white mt-0.5">
              MP4 · MKV · MOV · AVI · WEBM
            </p>
          </div>
          <div>
            <p className="text-[#52525E] dark:text-[#A1A1AA]">Signal Processing</p>
            <p className="font-mono font-medium text-[#0F0F16] dark:text-white mt-0.5">
              Pure Audio Bypass / 10-Band Peaking EQ
            </p>
          </div>
          <div>
            <p className="text-[#52525E] dark:text-[#A1A1AA]">Native Audio Core</p>
            <p className="font-mono font-medium text-[#0F0F16] dark:text-white mt-0.5">
              C++20 Biquad &amp; True-Bypass / WebAudio PWA
            </p>
          </div>
        </div>
      </div>

      <CppEnginePanel />
    </div>
  );
};
