import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useXedo } from '../context/XedoContext';
import { formatDuration } from '../utils/formatters';
import { ArtCover } from './BrandMark';

export const QueueSheet: React.FC = () => {
  const {
    queueOpen,
    setQueueOpen,
    queueIds,
    historyIds,
    tracks,
    currentTrack,
    playTrack,
    removeFromQueue,
    reorderQueue,
    clearQueue,
  } = useXedo();

  const [tab, setTab] = useState<'queue' | 'history'>('queue');

  const listIds = tab === 'queue' ? queueIds : historyIds;

  return (
    <AnimatePresence>
      {queueOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#111118] border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/8">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('queue')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] transition-colors ${
                    tab === 'queue'
                      ? 'bg-[var(--xedo-accent)] text-white'
                      : 'text-[#52525E] dark:text-[#A1A1AA]'
                  }`}
                >
                  Up Next ({queueIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] transition-colors ${
                    tab === 'history'
                      ? 'bg-[var(--xedo-accent)] text-white'
                      : 'text-[#52525E] dark:text-[#A1A1AA]'
                  }`}
                >
                  History ({historyIds.length})
                </button>
              </div>

              <div className="flex items-center gap-1">
                {tab === 'queue' && queueIds.length > 1 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-500 hover:bg-rose-500/10 min-h-[36px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close queue"
                  onClick={() => setQueueOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-black/6 dark:divide-white/6 px-4 py-2">
              {listIds.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#52525E] dark:text-[#A1A1AA]">
                  {tab === 'queue' ? 'Playback queue is empty.' : 'No playback history yet.'}
                </div>
              ) : (
                listIds.map((id, idx) => {
                  const track = tracks.find((t) => t.id === id);
                  if (!track) return null;
                  const isCurrent = currentTrack?.id === track.id && tab === 'queue';

                  return (
                    <div
                      key={`${id}-${idx}`}
                      className={`flex items-center justify-between gap-2 py-2.5 ${
                        isCurrent ? 'text-[var(--xedo-accent-fg)]' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(track.id)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left min-h-[44px]"
                      >
                        <ArtCover src={track.artworkUrl} alt={track.title} className="w-10 h-10 rounded-lg" />
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              isCurrent ? 'text-[var(--xedo-accent-fg)]' : 'text-[#0F0F16] dark:text-white'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate">
                            {track.artist} · {formatDuration(track.duration)}
                          </p>
                        </div>
                      </button>

                      {tab === 'queue' && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label="Move up"
                            onClick={() => reorderQueue(idx, idx - 1)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#52525E] dark:text-[#A1A1AA] disabled:opacity-25"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === queueIds.length - 1}
                            aria-label="Move down"
                            onClick={() => reorderQueue(idx, idx + 1)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#52525E] dark:text-[#A1A1AA] disabled:opacity-25"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Remove from queue"
                            onClick={() => removeFromQueue(idx)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-500"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
