import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Heart,
  ListPlus,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Shuffle,
  Square,
  Trash2,
} from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { MusicTab, SortField, Track } from '../types/media';
import { formatDuration, formatSampleRate } from '../utils/formatters';
import { ArtCover } from './BrandMark';

const TABS: { id: MusicTab; label: string }[] = [
  { id: 'songs', label: 'All Songs' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'genres', label: 'Genres' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'recent', label: 'Recently Played' },
  { id: 'most-played', label: 'Most Played' },
];

export const MusicLibraryView: React.FC = () => {
  const {
    tracks,
    playlists,
    musicTab,
    setMusicTab,
    settings,
    updateSettings,
    currentTrack,
    isPlaying,
    playTrack,
    toggleFavorite,
    setMultipleFavorites,
    playNextInQueue,
    addToQueue,
    addTracksToPlaylist,
    removeTrack,
  } = useXedo();

  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortField>(settings.defaultSort);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const [playlistPickerIds, setPlaylistPickerIds] = useState<string[] | null>(null);

  // Drill-down views for Albums, Artists, Genres
  const [drillFilter, setDrillFilter] = useState<{ type: 'album' | 'artist' | 'genre'; value: string } | null>(null);

  const filteredAndSortedTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = [...tracks];

    if (musicTab === 'favorites') {
      list = list.filter((t) => t.isFavorite);
    } else if (musicTab === 'recent') {
      list = list.filter((t) => t.lastPlayedAt).sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0));
    } else if (musicTab === 'most-played') {
      list = list.sort((a, b) => b.playCount - a.playCount);
    }

    if (drillFilter) {
      if (drillFilter.type === 'album') list = list.filter((t) => t.album === drillFilter.value);
      if (drillFilter.type === 'artist') list = list.filter((t) => t.artist === drillFilter.value);
      if (drillFilter.type === 'genre') list = list.filter((t) => t.genre === drillFilter.value);
    }

    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.genre.toLowerCase().includes(q)
      );
    }

    if (musicTab !== 'recent' && musicTab !== 'most-played') {
      list.sort((a, b) => {
        if (sortBy === 'duration') return a.duration - b.duration;
        return a[sortBy].localeCompare(b[sortBy]);
      });
    }

    return list;
  }, [tracks, musicTab, drillFilter, query, sortBy]);

  const albums = useMemo(() => {
    const map = new Map<string, { name: string; artist: string; artworkUrl?: string; tracks: Track[] }>();
    for (const t of tracks) {
      const existing = map.get(t.album);
      if (existing) {
        existing.tracks.push(t);
        if (!existing.artworkUrl && t.artworkUrl) existing.artworkUrl = t.artworkUrl;
      } else {
        map.set(t.album, { name: t.album, artist: t.artist, artworkUrl: t.artworkUrl, tracks: [t] });
      }
    }
    return Array.from(map.values()).filter((a) =>
      query.trim() ? a.name.toLowerCase().includes(query.toLowerCase()) || a.artist.toLowerCase().includes(query.toLowerCase()) : true
    );
  }, [tracks, query]);

  const artists = useMemo(() => {
    const map = new Map<string, { name: string; artworkUrl?: string; tracks: Track[] }>();
    for (const t of tracks) {
      const existing = map.get(t.artist);
      if (existing) {
        existing.tracks.push(t);
      } else {
        map.set(t.artist, { name: t.artist, artworkUrl: t.artworkUrl, tracks: [t] });
      }
    }
    return Array.from(map.values()).filter((a) =>
      query.trim() ? a.name.toLowerCase().includes(query.toLowerCase()) : true
    );
  }, [tracks, query]);

  const genres = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const g = t.genre || 'Unknown';
      const arr = map.get(g) ?? [];
      arr.push(t);
      map.set(g, arr);
    }
    return Array.from(map.entries()).map(([name, list]) => ({ name, tracks: list }));
  }, [tracks]);

  const alphabetLetters = useMemo(() => {
    const set = new Set<string>();
    for (const t of filteredAndSortedTracks) {
      const ch = (t.title[0] || '#').toUpperCase();
      set.add(/[A-Z]/.test(ch) ? ch : '#');
    }
    return Array.from(set).sort();
  }, [filteredAndSortedTracks]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSortChange = (field: SortField) => {
    setSortBy(field);
    updateSettings({ defaultSort: field });
  };

  const showTrackList =
    drillFilter !== null ||
    musicTab === 'songs' ||
    musicTab === 'favorites' ||
    musicTab === 'recent' ||
    musicTab === 'most-played';

  const scrollToLetter = (letter: string) => {
    const el = document.getElementById(`track-anchor-${letter}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const seenLetters = new Set<string>();

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-display text-[#0F0F16] dark:text-white">
            Music Library
          </h1>
          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
            {tracks.length} offline tracks · {albums.length} albums · {artists.length} artists
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (filteredAndSortedTracks.length > 0) {
                const shuffled = [...filteredAndSortedTracks].sort(() => Math.random() - 0.5);
                updateSettings({ shuffle: true });
                playTrack(shuffled[0].id, shuffled.map((t) => t.id));
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2 text-sm font-semibold text-[var(--xedo-cta-text)] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4" />
            <span>Shuffle Play</span>
          </button>

          {showTrackList && (
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode((m) => !m);
                setSelectedIds(new Set());
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium border transition-colors min-h-[44px] whitespace-nowrap ${
                multiSelectMode
                  ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)] text-[var(--xedo-accent-fg)]'
                  : 'bg-[#F1F1F5] dark:bg-[#191922] border-black/8 dark:border-white/10 text-[#0F0F16] dark:text-white'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>Select</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((tab) => {
          const active = musicTab === tab.id && !drillFilter;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMusicTab(tab.id);
                setDrillFilter(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                active
                  ? 'bg-[var(--xedo-accent)] text-[var(--xedo-cta-text)]'
                  : 'bg-[#F1F1F5] dark:bg-[#191922] text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52525E] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter songs, artists, albums, genres…"
            className="w-full rounded-xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 pl-10 pr-4 py-2.5 text-sm text-[#0F0F16] dark:text-white placeholder:text-[#52525E] dark:placeholder:text-[#A1A1AA] focus:outline-none focus:border-[var(--xedo-accent-fg)] min-h-[44px]"
          />
        </div>

        {showTrackList && musicTab !== 'recent' && musicTab !== 'most-played' && (
          <div className="flex items-center gap-1 bg-[#F1F1F5] dark:bg-[#191922] p-1 rounded-xl border border-black/6 dark:border-white/6 overflow-x-auto no-scrollbar">
            {(['title', 'artist', 'album', 'duration'] as SortField[]).map((field) => (
              <button
                key={field}
                type="button"
                onClick={() => handleSortChange(field)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap min-h-[36px] ${
                  sortBy === field
                    ? 'bg-white dark:bg-[#22222D] text-[#0F0F16] dark:text-white shadow-sm'
                    : 'text-[#52525E] dark:text-[#A1A1AA]'
                }`}
              >
                {field}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Select Batch Action Bar */}
      {multiSelectMode && selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--xedo-accent-soft)] border border-[var(--xedo-accent-border)] px-4 py-3">
          <span className="text-sm font-medium text-[#0F0F16] dark:text-white">
            {selectedIds.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                addToQueue(Array.from(selectedIds));
                setMultiSelectMode(false);
                setSelectedIds(new Set());
              }}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#191922] text-xs font-medium text-[#0F0F16] dark:text-white min-h-[36px]"
            >
              Add to Queue
            </button>
            <button
              type="button"
              onClick={() => setPlaylistPickerIds(Array.from(selectedIds))}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#191922] text-xs font-medium text-[#0F0F16] dark:text-white min-h-[36px]"
            >
              Add to Playlist
            </button>
            <button
              type="button"
              onClick={() => {
                setMultipleFavorites(Array.from(selectedIds), true);
                setMultiSelectMode(false);
                setSelectedIds(new Set());
              }}
              className="px-3 py-1.5 rounded-lg bg-[var(--xedo-accent)] text-xs font-medium text-[var(--xedo-cta-text)] min-h-[36px]"
            >
              Favorite
            </button>
            <button
              type="button"
              onClick={() => {
                setMultipleFavorites(Array.from(selectedIds), false);
                setMultiSelectMode(false);
                setSelectedIds(new Set());
              }}
              className="px-3 py-1.5 rounded-lg bg-black/10 dark:bg-white/10 text-xs font-medium text-[#0F0F16] dark:text-white min-h-[36px]"
            >
              Unfavorite
            </button>
          </div>
        </div>
      )}

      {/* Drill-Down Header */}
      {drillFilter && (
        <div className="flex items-center justify-between gap-3 border-b border-black/8 dark:border-white/8 pb-3">
          <button
            type="button"
            onClick={() => setDrillFilter(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--xedo-accent-fg)] min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {musicTab}</span>
          </button>
          <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
            {drillFilter.value}
          </p>
        </div>
      )}

      {/* ALBUMS GRID */}
      {musicTab === 'albums' && !drillFilter && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {albums.map((alb) => (
            <button
              key={alb.name}
              type="button"
              onClick={() => setDrillFilter({ type: 'album', value: alb.name })}
              className="group text-left rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6 p-3 hover:border-[var(--xedo-accent-border)] transition-colors"
            >
              <ArtCover
                src={alb.artworkUrl}
                alt={alb.name}
                variant="album"
                className="w-full aspect-square rounded-xl"
              />
              <p className="mt-2.5 text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                {alb.name}
              </p>
              <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                {alb.artist} · {alb.tracks.length} song{alb.tracks.length === 1 ? '' : 's'}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* ARTISTS LIST / GRID */}
      {musicTab === 'artists' && !drillFilter && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {artists.map((art) => (
            <button
              key={art.name}
              type="button"
              onClick={() => setDrillFilter({ type: 'artist', value: art.name })}
              className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6 hover:border-[var(--xedo-accent-border)] text-left transition-colors"
            >
              <ArtCover src={art.artworkUrl} alt={art.name} className="w-14 h-14 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                  {art.name}
                </p>
                <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
                  {art.tracks.length} track{art.tracks.length === 1 ? '' : 's'}
                </p>
              </div>
              <Play className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
            </button>
          ))}
        </div>
      )}

      {/* GENRES GRID */}
      {musicTab === 'genres' && !drillFilter && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {genres.map((g) => (
            <button
              key={g.name}
              type="button"
              onClick={() => setDrillFilter({ type: 'genre', value: g.name })}
              className="p-4 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6 hover:border-[var(--xedo-accent-border)] text-left transition-colors min-h-[88px] flex flex-col justify-between"
            >
              <p className="text-base font-semibold text-[#0F0F16] dark:text-white font-display">
                {g.name}
              </p>
              <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
                {g.tracks.length} track{g.tracks.length === 1 ? '' : 's'}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* TRACK LIST WITH ALPHABETICAL INDEXING */}
      {showTrackList && (
        <div className="relative flex gap-3">
          <div className="flex-1 min-w-0">
            {filteredAndSortedTracks.length === 0 ? (
              <div className="rounded-2xl bg-[#F1F1F5] dark:bg-[#191922] p-8 text-center text-sm text-[#52525E] dark:text-[#A1A1AA]">
                No matching tracks found.
              </div>
            ) : (
              <div className="divide-y divide-black/6 dark:divide-white/6 rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/6">
                {filteredAndSortedTracks.map((track) => {
                  const isActive = currentTrack?.id === track.id;
                  const ch = (track.title[0] || '#').toUpperCase();
                  const anchorLetter = /[A-Z]/.test(ch) ? ch : '#';
                  const isFirstOfLetter = !seenLetters.has(anchorLetter);
                  if (isFirstOfLetter) seenLetters.add(anchorLetter);
                  const isChecked = selectedIds.has(track.id);

                  return (
                    <div
                      key={track.id}
                      id={isFirstOfLetter ? `track-anchor-${anchorLetter}` : undefined}
                      className={`relative flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 transition-colors ${
                        isActive ? 'bg-[var(--xedo-accent-soft)]' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {multiSelectMode && (
                          <button
                            type="button"
                            onClick={() => toggleSelect(track.id)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--xedo-accent-fg)] -ml-2"
                            aria-label={`Select ${track.title}`}
                          >
                            {isChecked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-[#A1A1AA]" />}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            multiSelectMode
                              ? toggleSelect(track.id)
                              : playTrack(
                                  track.id,
                                  filteredAndSortedTracks.map((t) => t.id)
                                )
                          }
                          className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[44px]"
                        >
                          <ArtCover src={track.artworkUrl} alt={track.title} className="w-11 h-11 rounded-xl" />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold truncate ${
                                isActive ? 'text-[var(--xedo-accent-fg)]' : 'text-[#0F0F16] dark:text-white'
                              }`}
                            >
                              {track.title}
                            </p>
                            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                              {track.artist} · {track.album} · {track.format} · {formatSampleRate(track.sampleRate)}
                            </p>
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="hidden sm:inline text-xs font-mono tabular-nums text-[#52525E] dark:text-[#A1A1AA] mr-2">
                          {formatDuration(track.duration)}
                        </span>

                        <button
                          type="button"
                          aria-label={track.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                          onClick={() => toggleFavorite(track.id)}
                          className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors ${
                            track.isFavorite
                              ? 'text-[var(--xedo-accent-fg)]'
                              : 'text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${track.isFavorite ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          aria-label="Track options"
                          onClick={() =>
                            setOpenMenuTrackId((prev) => (prev === track.id ? null : track.id))
                          }
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>

                      {openMenuTrackId === track.id && (
                        <div className="absolute right-4 top-14 z-30 w-52 rounded-2xl bg-white dark:bg-[#22222D] border border-black/10 dark:border-white/10 shadow-2xl py-1.5 text-sm">
                          <button
                            type="button"
                            onClick={() => {
                              playNextInQueue(track.id);
                              setOpenMenuTrackId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-[#0F0F16] dark:text-white hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <Play className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                            <span>Play Next</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addToQueue([track.id]);
                              setOpenMenuTrackId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-[#0F0F16] dark:text-white hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <ListPlus className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                            <span>Add to Queue</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPlaylistPickerIds([track.id]);
                              setOpenMenuTrackId(null);
                            }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-[#0F0F16] dark:text-white hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <Plus className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                            <span>Add to Playlist</span>
                          </button>
                          {track.sourceType === 'imported' && (
                            <button
                              type="button"
                              onClick={() => {
                                removeTrack(track.id);
                                setOpenMenuTrackId(null);
                              }}
                              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Remove File</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Alphabetical Quick Jump Index */}
          {sortBy === 'title' && alphabetLetters.length > 2 && (
            <div
              aria-label="Alphabetical Index"
              className="hidden sm:flex flex-col items-center justify-start gap-0.5 py-2 px-1 sticky top-4 self-start"
            >
              {alphabetLetters.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => scrollToLetter(letter)}
                  className="w-6 h-6 text-[11px] font-mono text-[#52525E] dark:text-[#A1A1AA] hover:text-[var(--xedo-accent-fg)] rounded flex items-center justify-center"
                >
                  {letter}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add to Playlist Modal */}
      {playlistPickerIds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-[#0F0F16] dark:text-white">
              Add to Playlist
            </h3>
            <div className="mt-3 space-y-1.5 max-h-64 overflow-y-auto">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    addTracksToPlaylist(pl.id, playlistPickerIds);
                    setPlaylistPickerIds(null);
                    setMultiSelectMode(false);
                    setSelectedIds(new Set());
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] hover:bg-[var(--xedo-accent-soft)] text-left min-h-[44px]"
                >
                  <span className="text-sm font-medium text-[#0F0F16] dark:text-white truncate">
                    {pl.name}
                  </span>
                  <span className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
                    {pl.trackIds.length} tracks
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPlaylistPickerIds(null)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-black/5 dark:bg-white/10 text-sm font-medium text-[#0F0F16] dark:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
