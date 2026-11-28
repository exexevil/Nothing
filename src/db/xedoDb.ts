import {
  BUILT_IN_EQ_PRESETS,
  DEFAULT_THEME_CUSTOMIZATION,
  DEFAULT_USER_SETTINGS,
  EqualizerPreset,
  PlaybackStateRecord,
  Playlist,
  Track,
  UserSettings,
  VideoItem,
} from '../types/media';

const DB_NAME = 'xedo_offline_db';
const DB_VERSION = 1;

const STORES = {
  tracks: 'tracks',
  videos: 'videos',
  playlists: 'playlists',
  eqPresets: 'eqPresets',
  settings: 'settings',
  playbackState: 'playbackState',
} as const;

export const SEED_ARTWORK = {
  nocturne: '/src/assets/images/album_nocturne_echoes_1795875072423.jpg',
  horizon: '/src/assets/images/album_velvet_horizon_1795875073873.jpg',
  analog: '/src/assets/images/album_analog_pulse_1795875074373.jpg',
  monolith: '/src/assets/images/album_monolith_dub_1795875074817.jpg',
  studioVideo: '/src/assets/images/video_studio_session_1795875075410.jpg',
  appIcon: '/src/assets/images/xedo_app_icon_1795875072330.jpg',
};

function createSeedTracks(): Track[] {
  const now = Date.now();
  return [
    {
      id: 'seed-track-1',
      title: 'Obsidian Nocturne',
      artist: 'Klara Lindqvist',
      album: 'Nocturne Echoes',
      genre: 'Ambient',
      duration: 28,
      format: 'WAV',
      sampleRate: 44100,
      bitrate: 1411,
      artworkUrl: SEED_ARTWORK.nocturne,
      folder: '/Music/Studio Masters',
      addedAt: now - 3600_000 * 12,
      playCount: 14,
      lastPlayedAt: now - 3600_000 * 2,
      lastPosition: 0,
      isFavorite: true,
      sourceType: 'bundled',
      bundledPresetId: 'nocturne_1',
    },
    {
      id: 'seed-track-2',
      title: 'Glass Resonance',
      artist: 'Klara Lindqvist',
      album: 'Nocturne Echoes',
      genre: 'Classical',
      duration: 26,
      format: 'WAV',
      sampleRate: 44100,
      bitrate: 1411,
      artworkUrl: SEED_ARTWORK.nocturne,
      folder: '/Music/Studio Masters',
      addedAt: now - 3600_000 * 11,
      playCount: 9,
      lastPlayedAt: now - 3600_000 * 5,
      lastPosition: 0,
      isFavorite: false,
      sourceType: 'bundled',
      bundledPresetId: 'nocturne_2',
    },
    {
      id: 'seed-track-3',
      title: 'Velvet Horizon',
      artist: 'Soren & The Tide',
      album: 'Fjord Drift',
      genre: 'Acoustic',
      duration: 26,
      format: 'WAV',
      sampleRate: 44100,
      bitrate: 1411,
      artworkUrl: SEED_ARTWORK.horizon,
      folder: '/Music/Nordic Acoustic',
      addedAt: now - 3600_000 * 9,
      playCount: 18,
      lastPlayedAt: now - 3600_000 * 1,
      lastPosition: 6,
      isFavorite: true,
      sourceType: 'bundled',
      bundledPresetId: 'horizon_1',
    },
    {
      id: 'seed-track-4',
      title: 'Analog Pulse (Direct Master)',
      artist: 'Marek Voss',
      album: 'Hardware Studies',
      genre: 'Electronic',
      duration: 24,
      format: 'WAV',
      sampleRate: 44100,
      bitrate: 1411,
      artworkUrl: SEED_ARTWORK.analog,
      folder: '/Music/Electronic',
      addedAt: now - 3600_000 * 7,
      playCount: 11,
      lastPlayedAt: now - 3600_000 * 8,
      lastPosition: 0,
      isFavorite: true,
      sourceType: 'bundled',
      bundledPresetId: 'analog_1',
    },
    {
      id: 'seed-track-5',
      title: 'Monolith Dub IV',
      artist: 'Aether Unit',
      album: 'Concrete Acoustics',
      genre: 'Dub Techno',
      duration: 28,
      format: 'WAV',
      sampleRate: 44100,
      bitrate: 1411,
      artworkUrl: SEED_ARTWORK.monolith,
      folder: '/Music/Electronic',
      addedAt: now - 3600_000 * 4,
      playCount: 7,
      lastPosition: 0,
      isFavorite: false,
      sourceType: 'bundled',
      bundledPresetId: 'monolith_1',
    },
    {
      id: 'seed-track-6',
      title: 'Late Quartet in Bb',
      artist: 'Soren & The Tide',
      album: 'Fjord Drift',
      genre: 'Jazz',
      duration: 24,
      format: 'WAV',
      sampleRate: 44100,
      bitrate: 1411,
      artworkUrl: SEED_ARTWORK.horizon,
      folder: '/Music/Nordic Acoustic',
      addedAt: now - 3600_000 * 2,
      playCount: 5,
      lastPosition: 0,
      isFavorite: false,
      sourceType: 'bundled',
      bundledPresetId: 'horizon_2',
    },
  ];
}

function createSeedVideos(): VideoItem[] {
  const now = Date.now();
  return [
    {
      id: 'seed-video-1',
      title: 'Late Night Mastering Session — Room A',
      subtitle: 'Klara Lindqvist · Acoustic Live Take',
      duration: 24,
      format: 'WEBM',
      resolution: '1280×720',
      thumbnailUrl: SEED_ARTWORK.studioVideo,
      addedAt: now - 3600_000 * 10,
      lastWatchedAt: now - 3600_000 * 3,
      lastPosition: 4,
      sourceType: 'bundled',
      bundledVideoId: 'studio_session_1',
    },
    {
      id: 'seed-video-2',
      title: 'Hardware Studies — Modular Desk Reel',
      subtitle: 'Marek Voss · Direct Signal Capture',
      duration: 20,
      format: 'WEBM',
      resolution: '1280×720',
      thumbnailUrl: SEED_ARTWORK.analog,
      addedAt: now - 3600_000 * 5,
      lastPosition: 0,
      sourceType: 'bundled',
      bundledVideoId: 'studio_session_2',
    },
  ];
}

function createSeedPlaylists(): Playlist[] {
  const now = Date.now();
  return [
    {
      id: 'playlist-late-night',
      name: 'Midnight Pure Reference',
      description: 'Reference tracks curated for late-night critical listening.',
      trackIds: ['seed-track-1', 'seed-track-3', 'seed-track-5'],
      customArtwork: SEED_ARTWORK.nocturne,
      createdAt: now - 3600_000 * 10,
      updatedAt: now - 3600_000 * 10,
    },
    {
      id: 'playlist-analog',
      name: 'Hardware & Pulse',
      description: 'Warm sub-bass and precision transient cuts.',
      trackIds: ['seed-track-4', 'seed-track-5', 'seed-track-2'],
      customArtwork: SEED_ARTWORK.analog,
      createdAt: now - 3600_000 * 6,
      updatedAt: now - 3600_000 * 6,
    },
  ];
}

class XedoDatabase {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORES.tracks)) {
          db.createObjectStore(STORES.tracks, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.videos)) {
          db.createObjectStore(STORES.videos, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.playlists)) {
          db.createObjectStore(STORES.playlists, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.eqPresets)) {
          db.createObjectStore(STORES.eqPresets, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.settings)) {
          db.createObjectStore(STORES.settings, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.playbackState)) {
          db.createObjectStore(STORES.playbackState, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return this.dbPromise;
  }

  private async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  }

  private async getById<T>(storeName: string, id: string): Promise<T | undefined> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  }

  private async putItem<T>(storeName: string, item: T): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private async deleteItem(storeName: string, id: string): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async initializeIfEmpty(): Promise<{
    tracks: Track[];
    videos: VideoItem[];
    playlists: Playlist[];
    eqPresets: EqualizerPreset[];
    settings: UserSettings;
    playbackState: PlaybackStateRecord;
  }> {
    let tracks = await this.getAll<Track>(STORES.tracks);
    let videos = await this.getAll<VideoItem>(STORES.videos);
    let playlists = await this.getAll<Playlist>(STORES.playlists);
    let eqPresets = await this.getAll<EqualizerPreset>(STORES.eqPresets);
    const settingsRec = await this.getById<UserSettings & { id: string }>(STORES.settings, 'user');
    let playbackState = await this.getById<PlaybackStateRecord>(STORES.playbackState, 'current');

    if (tracks.length === 0) {
      tracks = createSeedTracks();
      for (const t of tracks) {
        await this.putItem(STORES.tracks, t);
      }
    }

    if (videos.length === 0) {
      videos = createSeedVideos();
      for (const v of videos) {
        await this.putItem(STORES.videos, v);
      }
    }

    if (playlists.length === 0) {
      playlists = createSeedPlaylists();
      for (const p of playlists) {
        await this.putItem(STORES.playlists, p);
      }
    }

    if (eqPresets.length === 0) {
      eqPresets = [...BUILT_IN_EQ_PRESETS];
      for (const eq of eqPresets) {
        await this.putItem(STORES.eqPresets, eq);
      }
    }

    let settings: UserSettings;
    if (!settingsRec) {
      settings = { ...DEFAULT_USER_SETTINGS };
      await this.putItem(STORES.settings, { id: 'user', ...settings });
    } else {
      const { id: _ignored, ...rest } = settingsRec;
      settings = {
        ...DEFAULT_USER_SETTINGS,
        ...rest,
        activeThemeId: rest.activeThemeId || DEFAULT_USER_SETTINGS.activeThemeId,
        themeCustomization: {
          ...DEFAULT_THEME_CUSTOMIZATION,
          ...(rest.themeCustomization || {}),
        },
      };
      if (!rest.accentMigratedToDarkBlue) {
        settings.accentColor = '#1D4ED8';
        settings.accentMigratedToDarkBlue = true;
        await this.putItem(STORES.settings, { id: 'user', ...settings });
      }
    }

    if (!playbackState) {
      playbackState = {
        id: 'current',
        currentTrackId: tracks[0]?.id ?? null,
        queueTrackIds: tracks.map((t) => t.id),
        historyTrackIds: tracks.slice(0, 2).map((t) => t.id),
        currentPosition: 0,
        updatedAt: Date.now(),
      };
      await this.putItem(STORES.playbackState, playbackState);
    }

    // Verify imported blobs exist gracefully
    tracks = tracks.map((t) =>
      t.sourceType === 'imported' && !t.fileBlob ? { ...t, fileMissing: true } : t
    );

    return { tracks, videos, playlists, eqPresets, settings, playbackState };
  }

  saveTrack(track: Track) {
    return this.putItem(STORES.tracks, track);
  }

  deleteTrack(id: string) {
    return this.deleteItem(STORES.tracks, id);
  }

  saveVideo(video: VideoItem) {
    return this.putItem(STORES.videos, video);
  }

  deleteVideo(id: string) {
    return this.deleteItem(STORES.videos, id);
  }

  savePlaylist(playlist: Playlist) {
    return this.putItem(STORES.playlists, playlist);
  }

  deletePlaylist(id: string) {
    return this.deleteItem(STORES.playlists, id);
  }

  saveEqPreset(preset: EqualizerPreset) {
    return this.putItem(STORES.eqPresets, preset);
  }

  deleteEqPreset(id: string) {
    return this.deleteItem(STORES.eqPresets, id);
  }

  saveSettings(settings: UserSettings) {
    return this.putItem(STORES.settings, { id: 'user', ...settings });
  }

  savePlaybackState(state: PlaybackStateRecord) {
    return this.putItem(STORES.playbackState, state);
  }

  async requestPersistentStorage(): Promise<boolean> {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        const already = await navigator.storage.persisted?.();
        if (already) return true;
        return await navigator.storage.persist();
      }
    } catch {
      // Browser declined or unsupported
    }
    return false;
  }

  async getStorageStatus(): Promise<{
    supported: boolean;
    persisted: boolean;
    usageBytes: number;
    quotaBytes: number;
  }> {
    try {
      const hasStorage = typeof navigator !== 'undefined' && Boolean(navigator.storage);
      if (!hasStorage) {
        return { supported: false, persisted: false, usageBytes: 0, quotaBytes: 0 };
      }
      const persisted = (await navigator.storage.persisted?.()) ?? false;
      const est = (await navigator.storage.estimate?.()) ?? { usage: 0, quota: 0 };
      return {
        supported: true,
        persisted,
        usageBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
      };
    } catch {
      return { supported: false, persisted: false, usageBytes: 0, quotaBytes: 0 };
    }
  }
}

export const xedoDb = new XedoDatabase();
