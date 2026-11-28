export type ThemeMode = 'dark' | 'light';

export type AccentColor = '#1D4ED8' | '#1E3A8A' | '#A276FF' | '#38BDF8' | '#34D399' | '#FB7185';

export type RepeatMode = 'off' | 'all' | 'one';

export type SortField = 'title' | 'artist' | 'album' | 'duration';

export type MusicTab =
  | 'songs'
  | 'albums'
  | 'artists'
  | 'genres'
  | 'favorites'
  | 'recent'
  | 'most-played';

export type MainSection = 'home' | 'music' | 'videos' | 'library';

export type LibrarySubScreen =
  | 'hub'
  | 'playlists'
  | 'equalizer'
  | 'pure-audio'
  | 'sleep-timer'
  | 'settings'
  | 'about'
  | 'permissions';

export type AppLanguage = 'en' | 'ja' | 'de' | 'es';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number; // seconds
  format: string; // FLAC, WAV, MP3, AAC, M4A, OGG, OPUS
  sampleRate: number; // Hz e.g. 44100, 48000, 96000
  bitrate: number; // kbps
  artworkUrl?: string;
  folder: string;
  addedAt: number;
  playCount: number;
  lastPlayedAt?: number;
  lastPosition: number;
  isFavorite: boolean;
  sourceType: 'bundled' | 'imported';
  bundledPresetId?: string;
  fileName?: string;
  fileSize?: number;
  fileBlob?: Blob;
  fileMissing?: boolean;
}

export interface VideoItem {
  id: string;
  title: string;
  subtitle: string;
  duration: number;
  format: string;
  resolution: string;
  thumbnailUrl?: string;
  addedAt: number;
  lastWatchedAt?: number;
  lastPosition: number;
  sourceType: 'bundled' | 'imported';
  bundledVideoId?: string;
  fileName?: string;
  fileSize?: number;
  fileBlob?: Blob;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  customArtwork?: string;
  createdAt: number;
  updatedAt: number;
}

export interface EqualizerPreset {
  id: string;
  name: string;
  isBuiltIn: boolean;
  bands: number[]; // 10 bands in dB (-12 to +12)
  bassBoost: number; // 0 to 12 dB
  trebleBoost: number; // -6 to +12 dB
  reverbMix: number; // 0 to 0.5
  stereoWidth: number; // 0 to 1
}

export type PlayerThemeId =
  | 'midnight-purple'
  | 'amoled-black'
  | 'ocean-blue'
  | 'sunset-orange'
  | 'rose-gold'
  | 'forest-green'
  | 'cyber-neon'
  | 'liquid-glass';

export type ArtworkShape = 'rounded' | 'circle' | 'sharp' | 'floating';
export type ControlButtonStyle = 'glow' | 'monochrome' | 'glass' | 'tech';
export type VisualizerStyle = 'bars' | 'waveform' | 'halo' | 'pulse' | 'off';
export type AnimationIntensity = 'full' | 'subtle' | 'minimal';

export interface ThemeCustomization {
  accentColor: string | null;
  backgroundColor: string | null;
  artworkShape: ArtworkShape | null;
  buttonStyle: ControlButtonStyle | null;
  visualizerStyle: VisualizerStyle | null;
  animationIntensity: AnimationIntensity | null;
}

export const DEFAULT_THEME_CUSTOMIZATION: ThemeCustomization = {
  accentColor: null,
  backgroundColor: null,
  artworkShape: null,
  buttonStyle: null,
  visualizerStyle: null,
  animationIntensity: null,
};

export interface UserSettings {
  theme: ThemeMode;
  accentColor: AccentColor;
  activeThemeId: PlayerThemeId;
  themeCustomization: ThemeCustomization;
  dynamicAlbumColors: boolean;
  pureAudioMode: boolean; // ON by default
  activeEqPresetId: string;
  playbackSpeed: number;
  autoplay: boolean;
  resumeLastSession: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  defaultSort: SortField;
  excludedFolders: string[];
  language: AppLanguage;
  onboardingCompleted: boolean;
  permissionsGranted: boolean;
  accentMigratedToDarkBlue?: boolean;
}

export interface PlaybackStateRecord {
  id: 'current';
  currentTrackId: string | null;
  queueTrackIds: string[];
  historyTrackIds: string[];
  currentPosition: number;
  updatedAt: number;
}

export interface SleepTimerState {
  active: boolean;
  mode: 'duration' | 'end-of-song';
  endsAt: number | null;
  totalMinutes: number;
  remainingSeconds: number;
}

export const EQ_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const BUILT_IN_EQ_PRESETS: EqualizerPreset[] = [
  {
    id: 'flat',
    name: 'Flat',
    isBuiltIn: true,
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bassBoost: 0,
    trebleBoost: 0,
    reverbMix: 0,
    stereoWidth: 0,
  },
  {
    id: 'rock',
    name: 'Rock',
    isBuiltIn: true,
    bands: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5],
    bassBoost: 4,
    trebleBoost: 3,
    reverbMix: 0.08,
    stereoWidth: 0.2,
  },
  {
    id: 'pop',
    name: 'Pop',
    isBuiltIn: true,
    bands: [-1, 2, 4, 4, 2, 0, -1, 1, 3, 3],
    bassBoost: 3,
    trebleBoost: 2,
    reverbMix: 0.05,
    stereoWidth: 0.15,
  },
  {
    id: 'classical',
    name: 'Classical',
    isBuiltIn: true,
    bands: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4],
    bassBoost: 1,
    trebleBoost: 3,
    reverbMix: 0.14,
    stereoWidth: 0.25,
  },
  {
    id: 'jazz',
    name: 'Jazz',
    isBuiltIn: true,
    bands: [3, 2, 1, 2, -2, -2, 0, 2, 3, 3],
    bassBoost: 2,
    trebleBoost: 2,
    reverbMix: 0.1,
    stereoWidth: 0.2,
  },
  {
    id: 'acoustic',
    name: 'Acoustic',
    isBuiltIn: true,
    bands: [3, 2, 1, 1, 2, 1, 2, 3, 3, 2],
    bassBoost: 1,
    trebleBoost: 2,
    reverbMix: 0.08,
    stereoWidth: 0.1,
  },
  {
    id: 'electronic',
    name: 'Electronic',
    isBuiltIn: true,
    bands: [6, 5, 3, 0, -2, 0, 2, 4, 5, 6],
    bassBoost: 6,
    trebleBoost: 4,
    reverbMix: 0.12,
    stereoWidth: 0.35,
  },
];

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'dark',
  accentColor: '#1D4ED8',
  activeThemeId: 'liquid-glass',
  themeCustomization: { ...DEFAULT_THEME_CUSTOMIZATION },
  dynamicAlbumColors: true,
  pureAudioMode: true, // Strictly ON by default for new installations
  activeEqPresetId: 'flat',
  playbackSpeed: 1.0,
  autoplay: true,
  resumeLastSession: true,
  shuffle: false,
  repeatMode: 'all',
  defaultSort: 'title',
  excludedFolders: [],
  language: 'en',
  onboardingCompleted: false,
  permissionsGranted: false,
  accentMigratedToDarkBlue: true,
};
