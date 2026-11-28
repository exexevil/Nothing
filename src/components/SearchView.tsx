import React, { useMemo, useState } from 'react';
import { Disc3, Film, ListMusic, Play, Search, User, X } from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { formatDuration } from '../utils/formatters';
import { ArtCover } from './BrandMark';

export const SearchView: React.FC = () => {
  const {
    searchOpen,
    setSearchOpen,
    tracks,
    videos,
    playlists,
    playTrack,
    playPlaylist,
    openVideoPlayer,
    setActiveSection,
    setMusicTab,
  } = useXedo();

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        songs: tracks.slice(0, 5),
        artists: [] as string[],
        albums: [] as { album: string; artist: string; artworkUrl?: string; firstId: string }[],
        playlists: playlists.slice(0, 3),
        videos: videos.slice(0, 2),
      };
    }

    const songs = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );

    const artistSet = new Set<string>();
    const albumMap = new Map<string, { album: string; artist: string; artworkUrl?: string; firstId: string }>();

    for (const t of tracks) {
      if (t.artist.toLowerCase().includes(q)) artistSet.add(t.artist);
      if (t.album.toLowerCase().includes(q) && !albumMap.has(t.album)) {
        albumMap.set(t.album, {
          album: t.album,
          artist: t.artist,
          artworkUrl: t.artworkUrl,
          firstId: t.id,
        });
      }
    }

    const matchedPlaylists = playlists.filter((p) => p.name.toLowerCase().includes(q));
    const matchedVideos = videos.filter(
      (v) => v.title.toLowerCase().includes(q) || v.subtitle.toLowerCase().includes(q)
    );

    return {
      songs,
      artists: Array.from(artistSet),
      albums: Array.from(albumMap.values()),
      playlists: matchedPlaylists,
      videos: matchedVideos,
    };
  }, [query, tracks, playlists, videos]);

  if (!searchOpen) return null;

  const hasAnyResult =
    results.songs.length > 0 ||
    results.artists.length > 0 ||
    results.albums.length > 0 ||
    results.playlists.length > 0 ||
    results.videos.length > 0;

  return (
    <div className="fixed inset-0 z-[65] flex flex-col bg-[#F8F8FA] dark:bg-[#09090D] text-[#0F0F16] dark:text-white">
      <div className="flex items-center gap-3 px-4 sm:px-8 py-4 border-b border-black/8 dark:border-white/8 bg-white dark:bg-[#111118]">
        <Search className="w-5 h-5 text-[var(--xedo-accent-fg)] shrink-0" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs, artists, albums, playlists, or videos…"
          className="flex-1 bg-transparent text-base text-[#0F0F16] dark:text-white placeholder:text-[#52525E] dark:placeholder:text-[#A1A1AA] focus:outline-none min-h-[44px]"
        />
        <button
          type="button"
          aria-label="Close Search"
          onClick={() => setSearchOpen(false)}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 space-y-8">
        {!hasAnyResult ? (
          <div className="py-16 text-center text-sm text-[#52525E] dark:text-[#A1A1AA]">
            No results matching &ldquo;{query}&rdquo; in your offline library.
          </div>
        ) : (
          <>
            {results.songs.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA] mb-3">
                  {query ? 'Songs' : 'Suggested Songs'}
                </h2>
                <div className="divide-y divide-black/6 dark:divide-white/6 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8">
                  {results.songs.map((track) => (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        playTrack(track.id);
                        setSearchOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] min-h-[56px]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ArtCover src={track.artworkUrl} alt={track.title} className="w-10 h-10 rounded-lg" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{track.title}</p>
                          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                            {track.artist} · {track.album}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#52525E] dark:text-[#A1A1AA]">
                        {formatDuration(track.duration)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {results.artists.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA] mb-3">Artists</h2>
                <div className="flex flex-wrap gap-2.5">
                  {results.artists.map((artist) => (
                    <button
                      key={artist}
                      type="button"
                      onClick={() => {
                        setActiveSection('music');
                        setMusicTab('artists');
                        setSearchOpen(false);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 px-4 py-2.5 text-sm font-medium min-h-[44px]"
                    >
                      <User className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                      <span>{artist}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {results.albums.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA] mb-3">Albums</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.albums.map((alb) => (
                    <button
                      key={alb.album}
                      type="button"
                      onClick={() => {
                        playTrack(alb.firstId);
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 text-left"
                    >
                      <ArtCover src={alb.artworkUrl} alt={alb.album} variant="album" className="w-12 h-12 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{alb.album}</p>
                        <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">{alb.artist}</p>
                      </div>
                      <Disc3 className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {results.playlists.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA] mb-3">Playlists</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        playPlaylist(pl.id);
                        setSearchOpen(false);
                      }}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ListMusic className="w-5 h-5 text-[var(--xedo-accent-fg)] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{pl.name}</p>
                          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">{pl.trackIds.length} songs</p>
                        </div>
                      </div>
                      <Play className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {results.videos.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[#52525E] dark:text-[#A1A1AA] mb-3">Videos</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.videos.map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        openVideoPlayer(vid.id);
                      }}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 text-left"
                    >
                      <Film className="w-5 h-5 text-[var(--xedo-accent-fg)] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{vid.title}</p>
                        <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                          {vid.format} · {formatDuration(vid.duration)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};
