import React, { useMemo, useRef } from 'react';
import {
  ChevronRight,
  FolderPlus,
  Heart,
  Play,
  Search,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { formatDuration, formatSampleRate, getGreeting } from '../utils/formatters';
import { ArtCover } from './BrandMark';

export const HomeView: React.FC = () => {
  const {
    tracks,
    videos,
    playlists,
    settings,
    playTrack,
    playPlaylist,
    openVideoPlayer,
    togglePureAudioMode,
    setSearchOpen,
    setActiveSection,
    setMusicTab,
    setLibrarySubScreen,
    importFiles,
    toggleFavorite,
    currentTrack,
    isPlaying,
  } = useXedo();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const greeting = getGreeting(settings.language);

  const continueListening = useMemo(
    () => tracks.filter((t) => t.lastPosition > 0 || t.lastPlayedAt).sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0)).slice(0, 6),
    [tracks]
  );

  const recentlyPlayed = useMemo(
    () => [...tracks].filter((t) => t.lastPlayedAt).sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0)).slice(0, 6),
    [tracks]
  );

  const recentlyAdded = useMemo(
    () => [...tracks].sort((a, b) => b.addedAt - a.addedAt).slice(0, 6),
    [tracks]
  );

  const favoriteSongs = useMemo(() => tracks.filter((t) => t.isFavorite).slice(0, 6), [tracks]);

  const mostPlayed = useMemo(
    () => [...tracks].sort((a, b) => b.playCount - a.playCount).slice(0, 6),
    [tracks]
  );

  const popularAlbums = useMemo(() => {
    const map = new Map<
      string,
      { album: string; artist: string; artworkUrl?: string; trackIds: string[]; totalPlays: number }
    >();
    for (const t of tracks) {
      const key = `${t.album}::${t.artist}`;
      const existing = map.get(key);
      if (existing) {
        existing.trackIds.push(t.id);
        existing.totalPlays += t.playCount;
        if (!existing.artworkUrl && t.artworkUrl) existing.artworkUrl = t.artworkUrl;
      } else {
        map.set(key, {
          album: t.album,
          artist: t.artist,
          artworkUrl: t.artworkUrl,
          trackIds: [t.id],
          totalPlays: t.playCount,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalPlays - a.totalPlays);
  }, [tracks]);

  const recentVideos = useMemo(
    () => [...videos].sort((a, b) => (b.lastWatchedAt || b.addedAt) - (a.lastWatchedAt || a.addedAt)).slice(0, 4),
    [videos]
  );

  return (
    <div className="space-y-9 pb-8">
      {/* Hero Greeting & Pure Audio Quick Switch */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#52525E] dark:text-[#A1A1AA]">
            Offline Library · {tracks.length} tracks · {videos.length} videos
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight font-display text-[#0F0F16] dark:text-white text-balance">
            {greeting}
          </h1>
          <p className="mt-1.5 text-sm text-[#52525E] dark:text-[#A1A1AA]">
            Your Music. Your World. Local playback ready with zero network dependency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
            onClick={() => togglePureAudioMode()}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium border transition-colors min-h-[44px] whitespace-nowrap ${
              settings.pureAudioMode
                ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)] text-[var(--xedo-accent-fg)]'
                : 'bg-[#F1F1F5] dark:bg-[#191922] border-black/8 dark:border-white/10 text-[#0F0F16] dark:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{settings.pureAudioMode ? 'Pure Audio: ON' : 'Pure Audio: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#191922] hover:bg-[#E7E7EE] dark:hover:bg-[#22222D] border border-black/8 dark:border-white/10 px-4 py-2.5 text-sm font-medium text-[#0F0F16] dark:text-white transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Search className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2.5 text-sm font-semibold text-[var(--xedo-cta-text)] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Import Media</span>
          </button>
        </div>
      </section>

      {tracks.length === 0 ? (
        <div className="rounded-3xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/8 dark:border-white/8 p-8 text-center">
          <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white">No audio files in library</h2>
          <p className="mt-2 text-sm text-[#52525E] dark:text-[#A1A1AA]">
            Import MP3, WAV, FLAC, AAC, M4A, or OGG files from your device to start listening offline.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] px-5 py-3 text-sm font-semibold text-[var(--xedo-cta-text)] min-h-[44px]"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Import Local Music</span>
          </button>
        </div>
      ) : (
        <>
          {/* Continue Listening & Quick Jump Grid */}
          {continueListening.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display">
                  Continue Listening
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMusicTab('recent');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline min-h-[44px]"
                >
                  <span>History</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {continueListening.slice(0, 6).map((track) => {
                  const active = currentTrack?.id === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => playTrack(track.id, tracks.map((t) => t.id), track.lastPosition)}
                      className={`group flex items-center gap-3.5 p-2.5 rounded-2xl text-left transition-colors border ${
                        active
                          ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)]'
                          : 'bg-white dark:bg-[#191922] hover:bg-[#F1F1F5] dark:hover:bg-[#22222D] border-black/8 dark:border-white/6'
                      }`}
                    >
                      <ArtCover src={track.artworkUrl} alt={track.title} className="w-14 h-14 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                          {track.title}
                        </p>
                        <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate mt-0.5">
                          {track.artist} · {track.format} · {formatDuration(track.duration)}
                        </p>
                      </div>
                      <span className="w-9 h-9 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 text-[#0F0F16] dark:text-white group-hover:bg-[var(--xedo-accent)] group-hover:text-white transition-colors shrink-0 mr-1">
                        <Play className={`w-4 h-4 fill-current ml-0.5 ${active && isPlaying ? 'text-[var(--xedo-accent-fg)] group-hover:text-white' : ''}`} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Popular Albums Horizontal Cards */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display">
                Popular Albums
              </h2>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('music');
                  setMusicTab('albums');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline min-h-[44px]"
              >
                <span>All Albums</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {popularAlbums.map((alb) => (
                <button
                  key={`${alb.album}-${alb.artist}`}
                  type="button"
                  onClick={() => playTrack(alb.trackIds[0], alb.trackIds)}
                  className="group w-40 sm:w-44 shrink-0 text-left"
                >
                  <div className="relative aspect-square rounded-2xl overflow-hidden border border-black/8 dark:border-white/8 bg-[#191922]">
                    <ArtCover
                      src={alb.artworkUrl}
                      alt={alb.album}
                      variant="album"
                      className="w-full h-full rounded-2xl group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)] flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                    {alb.album}
                  </p>
                  <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                    {alb.artist} · {alb.trackIds.length} track{alb.trackIds.length > 1 ? 's' : ''}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Two-Column Split: Favorite Songs & Most Played */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display">
                  Favorite Songs
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMusicTab('favorites');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline min-h-[44px]"
                >
                  <span>See All</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {favoriteSongs.length === 0 ? (
                <div className="rounded-2xl bg-[#F1F1F5] dark:bg-[#191922] p-5 text-sm text-[#52525E] dark:text-[#A1A1AA]">
                  Tap the heart icon on any track to keep your favorites right here.
                </div>
              ) : (
                <div className="divide-y divide-black/6 dark:divide-white/6 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6">
                  {favoriteSongs.map((track) => (
                    <div
                      key={track.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(track.id, favoriteSongs.map((t) => t.id))}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[44px]"
                      >
                        <ArtCover src={track.artworkUrl} alt={track.title} className="w-11 h-11 rounded-xl" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#0F0F16] dark:text-white truncate">
                            {track.title}
                          </p>
                          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                            {track.artist} · {formatSampleRate(track.sampleRate)}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Toggle favorite"
                        onClick={() => toggleFavorite(track.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--xedo-accent-fg)]"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display">
                  Most Played
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMusicTab('most-played');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline min-h-[44px]"
                >
                  <span>Leaderboard</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-black/6 dark:divide-white/6 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6">
                {mostPlayed.slice(0, 4).map((track, idx) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => playTrack(track.id, mostPlayed.map((t) => t.id))}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors min-h-[56px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 text-xs font-mono tabular-nums text-[#52525E] dark:text-[#A1A1AA]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <ArtCover src={track.artworkUrl} alt={track.title} className="w-10 h-10 rounded-lg" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F0F16] dark:text-white truncate">
                          {track.title}
                        </p>
                        <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                          {track.artist}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#52525E] dark:text-[#A1A1AA] shrink-0">
                      {track.playCount} plays
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Recently Played & Recently Added */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display mb-3">
                Recently Played
              </h2>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                {recentlyPlayed.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => playTrack(track.id)}
                    className="w-32 shrink-0 text-left group"
                  >
                    <ArtCover
                      src={track.artworkUrl}
                      alt={track.title}
                      className="w-32 h-32 rounded-2xl group-hover:opacity-90 transition-opacity"
                    />
                    <p className="mt-2 text-xs font-semibold text-[#0F0F16] dark:text-white truncate">
                      {track.title}
                    </p>
                    <p className="text-[11px] text-[#52525E] dark:text-[#A1A1AA] truncate">
                      {track.artist}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display mb-3">
                Recently Added
              </h2>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                {recentlyAdded.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => playTrack(track.id)}
                    className="w-32 shrink-0 text-left group"
                  >
                    <ArtCover
                      src={track.artworkUrl}
                      alt={track.title}
                      className="w-32 h-32 rounded-2xl group-hover:opacity-90 transition-opacity"
                    />
                    <p className="mt-2 text-xs font-semibold text-[#0F0F16] dark:text-white truncate">
                      {track.title}
                    </p>
                    <p className="text-[11px] text-[#52525E] dark:text-[#A1A1AA] truncate">
                      {track.format} · {formatDuration(track.duration)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Custom Playlists */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display">
                Custom Playlists
              </h2>
              <button
                type="button"
                onClick={() => {
                  setActiveSection('library');
                  setLibrarySubScreen('playlists');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline min-h-[44px]"
              >
                <span>Manage Playlists</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('library');
                      setLibrarySubScreen('playlists');
                    }}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <ArtCover src={pl.customArtwork} alt={pl.name} className="w-14 h-14 rounded-xl" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                        {pl.name}
                      </p>
                      <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
                        {pl.trackIds.length} track{pl.trackIds.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Play ${pl.name}`}
                    onClick={() => playPlaylist(pl.id)}
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--xedo-accent-soft)] text-[var(--xedo-accent-fg)] hover:bg-[var(--xedo-accent)] hover:text-[var(--xedo-cta-text)] flex items-center justify-center transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Recently Watched Videos */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#0F0F16] dark:text-white font-display">
                Recently Watched Videos
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('videos')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline min-h-[44px]"
              >
                <span>All Videos</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentVideos.map((vid) => (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => openVideoPlayer(vid.id)}
                  className="group text-left rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6 overflow-hidden hover:border-[var(--xedo-accent-border)] transition-colors"
                >
                  <div className="relative aspect-video bg-[#111118] overflow-hidden">
                    <ArtCover
                      src={vid.thumbnailUrl}
                      alt={vid.title}
                      className="w-full h-full rounded-none group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <span className="absolute bottom-2 right-2 text-[11px] font-mono tabular-nums text-white bg-black/75 px-1.5 py-0.5 rounded">
                      {formatDuration(vid.duration)}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                      {vid.title}
                    </p>
                    <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate mt-0.5">
                      {vid.format} · {vid.resolution}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Audio Engine Quick Card */}
          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/8 dark:border-white/8 p-5">
            <div>
              <h3 className="text-base font-semibold text-[#0F0F16] dark:text-white font-display">
                {settings.pureAudioMode ? 'Pure Audio Signal Active' : 'Custom Equalizer Processing Active'}
              </h3>
              <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
                {settings.pureAudioMode
                  ? 'All 10 EQ bands, bass boost, reverb, and spatial enhancements are bypassed.'
                  : '10-band peaking EQ and tone shaping are applied in real time.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveSection('library');
                setLibrarySubScreen(settings.pureAudioMode ? 'pure-audio' : 'equalizer');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 px-4 py-2.5 text-sm font-medium text-[#0F0F16] dark:text-white hover:border-[var(--xedo-accent-border)] transition-colors min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Sliders className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
              <span>Configure Audio Path</span>
            </button>
          </section>
        </>
      )}
    </div>
  );
};
