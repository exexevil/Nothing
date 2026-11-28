import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Edit3,
  ImagePlus,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { formatDuration } from '../utils/formatters';
import { ArtCover } from './BrandMark';

export const PlaylistsView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const {
    playlists,
    tracks,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addTracksToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    setPlaylistArtwork,
    playPlaylist,
    playTrack,
  } = useXedo();

  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    playlists[0]?.id ?? null
  );
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [addingSongs, setAddingSongs] = useState(false);

  const artworkInputRef = useRef<HTMLInputElement>(null);

  const activePlaylist = playlists.find((p) => p.id === selectedPlaylistId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const pl = createPlaylist(newName, newDesc);
    setSelectedPlaylistId(pl.id);
    setNewName('');
    setNewDesc('');
    setCreating(false);
  };

  const handleArtworkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activePlaylist) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPlaylistArtwork(activePlaylist.id, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 pb-8">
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
            <h1 className="text-2xl font-bold font-display text-[#0F0F16] dark:text-white">
              Playlists
            </h1>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
              {playlists.length} local playlist{playlists.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 p-5 space-y-3"
        >
          <h2 className="text-base font-semibold text-[#0F0F16] dark:text-white">Create Playlist</h2>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Playlist name"
            className="w-full rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/8 dark:border-white/10 px-3.5 py-2.5 text-sm text-[#0F0F16] dark:text-white focus:outline-none focus:border-[var(--xedo-accent-fg)]"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Optional description"
            className="w-full rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/8 dark:border-white/10 px-3.5 py-2.5 text-sm text-[#0F0F16] dark:text-white focus:outline-none focus:border-[var(--xedo-accent-fg)]"
          />
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="rounded-xl bg-[var(--xedo-accent)] px-4 py-2 text-sm font-semibold text-white min-h-[44px]"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-xl bg-black/5 dark:bg-white/10 px-4 py-2 text-sm font-medium text-[#0F0F16] dark:text-white min-h-[44px]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Playlist List */}
        <div className="lg:col-span-4 space-y-2.5">
          {playlists.map((pl) => {
            const active = pl.id === activePlaylist?.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  setSelectedPlaylistId(pl.id);
                  setEditing(false);
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left border transition-colors ${
                  active
                    ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)]'
                    : 'bg-white dark:bg-[#191922] border-black/8 dark:border-white/6 hover:border-[var(--xedo-accent-border)]'
                }`}
              >
                <ArtCover src={pl.customArtwork} alt={pl.name} className="w-12 h-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                    {pl.name}
                  </p>
                  <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
                    {pl.trackIds.length} track{pl.trackIds.length === 1 ? '' : 's'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Playlist Inspector */}
        <div className="lg:col-span-8">
          {!activePlaylist ? (
            <div className="rounded-2xl bg-[#F1F1F5] dark:bg-[#191922] p-8 text-center text-sm text-[#52525E] dark:text-[#A1A1AA]">
              Select or create a playlist to manage its tracks.
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative group">
                    <ArtCover
                      src={activePlaylist.customArtwork}
                      alt={activePlaylist.name}
                      className="w-20 h-20 rounded-2xl"
                    />
                    <input
                      ref={artworkInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleArtworkChange}
                    />
                    <button
                      type="button"
                      aria-label="Set custom playlist artwork"
                      onClick={() => artworkInputRef.current?.click()}
                      className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                    >
                      <ImagePlus className="w-5 h-5" />
                    </button>
                  </div>

                  <div>
                    {editing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="rounded-lg bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/15 px-3 py-1.5 text-sm text-[#0F0F16] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            renamePlaylist(activePlaylist.id, editName);
                            setEditing(false);
                          }}
                          className="rounded-lg bg-[var(--xedo-accent)] px-3 py-1.5 text-xs font-semibold text-white min-h-[36px]"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <h2 className="text-xl font-bold font-display text-[#0F0F16] dark:text-white">
                        {activePlaylist.name}
                      </h2>
                    )}
                    {activePlaylist.description && (
                      <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
                        {activePlaylist.description}
                      </p>
                    )}
                    <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
                      {activePlaylist.trackIds.length} songs
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playPlaylist(activePlaylist.id, false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2 text-xs sm:text-sm font-semibold text-white min-h-[44px]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playPlaylist(activePlaylist.id, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F0F16] dark:text-white min-h-[44px]"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>Shuffle</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Add songs to playlist"
                    onClick={() => setAddingSongs(true)}
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] flex items-center justify-center text-[#0F0F16] dark:text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Rename playlist"
                    onClick={() => {
                      setEditName(activePlaylist.name);
                      setEditing(true);
                    }}
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] flex items-center justify-center text-[#0F0F16] dark:text-white"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete playlist"
                    onClick={() => {
                      deletePlaylist(activePlaylist.id);
                      setSelectedPlaylistId(playlists.find((p) => p.id !== activePlaylist.id)?.id ?? null);
                    }}
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Track rows with reorder & remove */}
              {activePlaylist.trackIds.length === 0 ? (
                <div className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] p-6 text-center text-sm text-[#52525E] dark:text-[#A1A1AA]">
                  This playlist has no tracks yet. Tap + to add songs.
                </div>
              ) : (
                <div className="divide-y divide-black/6 dark:divide-white/6">
                  {activePlaylist.trackIds.map((tid, idx) => {
                    const track = tracks.find((t) => t.id === tid);
                    if (!track) return null;
                    return (
                      <div key={`${tid}-${idx}`} className="flex items-center justify-between gap-2 py-2.5">
                        <button
                          type="button"
                          onClick={() => playTrack(track.id, activePlaylist.trackIds)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[44px]"
                        >
                          <span className="w-5 text-xs font-mono tabular-nums text-[#52525E] dark:text-[#A1A1AA]">
                            {idx + 1}
                          </span>
                          <ArtCover src={track.artworkUrl} alt={track.title} className="w-10 h-10 rounded-lg" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#0F0F16] dark:text-white truncate">
                              {track.title}
                            </p>
                            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                              {track.artist} · {formatDuration(track.duration)}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label="Move track up"
                            onClick={() => reorderPlaylistTrack(activePlaylist.id, idx, idx - 1)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#52525E] dark:text-[#A1A1AA] disabled:opacity-30"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activePlaylist.trackIds.length - 1}
                            aria-label="Move track down"
                            onClick={() => reorderPlaylistTrack(activePlaylist.id, idx, idx + 1)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#52525E] dark:text-[#A1A1AA] disabled:opacity-30"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Remove track from playlist"
                            onClick={() => removeTrackFromPlaylist(activePlaylist.id, idx)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-500"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Songs Modal */}
      {addingSongs && activePlaylist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#0F0F16] dark:text-white">
                Add Songs to {activePlaylist.name}
              </h3>
              <button
                type="button"
                onClick={() => setAddingSongs(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#52525E] dark:text-[#A1A1AA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-black/6 dark:divide-white/6">
              {tracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => addTracksToPlaylist(activePlaylist.id, [track.id])}
                  className="w-full flex items-center justify-between gap-3 py-2.5 px-2 text-left hover:bg-black/5 dark:hover:bg-white/5 rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0">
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
                  <Plus className="w-4 h-4 text-[var(--xedo-accent-fg)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
