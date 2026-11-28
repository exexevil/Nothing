import React, { useState } from 'react';
import { ArrowLeft, Disc3, Moon, X } from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { formatDuration } from '../utils/formatters';

const PRESET_MINUTES = [5, 10, 15, 30, 45, 60];

export const SleepTimerView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const {
    sleepTimer,
    startSleepTimer,
    startSleepAfterCurrentSong,
    cancelSleepTimer,
  } = useXedo();

  const [customMin, setCustomMin] = useState('20');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(customMin, 10);
    if (Number.isFinite(mins) && mins > 0 && mins <= 480) {
      startSleepTimer(mins);
    }
  };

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
          <h1 className="text-2xl font-bold font-display text-[#0F0F16] dark:text-white">
            Sleep Timer
          </h1>
          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
            Smooth fade-out when timer expires
          </p>
        </div>
      </div>

      {/* Active Timer Status */}
      <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              sleepTimer.active
                ? 'bg-[var(--xedo-accent-soft)] text-[var(--xedo-accent-fg)]'
                : 'bg-black/5 dark:bg-white/10 text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            <Moon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#52525E] dark:text-[#A1A1AA]">Status</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F0F16] dark:text-white mt-0.5">
              {!sleepTimer.active
                ? 'Timer Off'
                : sleepTimer.mode === 'end-of-song'
                ? 'Stops After Current Song'
                : formatDuration(sleepTimer.remainingSeconds)}
            </p>
          </div>
        </div>

        {sleepTimer.active && (
          <button
            type="button"
            onClick={cancelSleepTimer}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/12 text-rose-500 px-4 py-2.5 text-sm font-semibold min-h-[44px]"
          >
            <X className="w-4 h-4" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {/* Preset Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PRESET_MINUTES.map((mins) => (
          <button
            key={mins}
            type="button"
            onClick={() => startSleepTimer(mins)}
            className={`rounded-2xl p-4 text-left border transition-colors min-h-[76px] ${
              sleepTimer.active && sleepTimer.mode === 'duration' && sleepTimer.totalMinutes === mins
                ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-fg)] text-[var(--xedo-accent-fg)]'
                : 'bg-white dark:bg-[#191922] border-black/8 dark:border-white/8 text-[#0F0F16] dark:text-white hover:border-[var(--xedo-accent-border)]'
            }`}
          >
            <p className="text-xl font-bold font-mono tabular-nums">{mins}</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">minutes</p>
          </button>
        ))}
      </div>

      {/* Stop After Current Song */}
      <button
        type="button"
        onClick={startSleepAfterCurrentSong}
        className={`w-full flex items-center justify-between rounded-2xl p-4 border text-left transition-colors min-h-[60px] ${
          sleepTimer.active && sleepTimer.mode === 'end-of-song'
            ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-fg)] text-[var(--xedo-accent-fg)]'
            : 'bg-white dark:bg-[#191922] border-black/8 dark:border-white/8 text-[#0F0F16] dark:text-white hover:border-[var(--xedo-accent-border)]'
        }`}
      >
        <div className="flex items-center gap-3">
          <Disc3 className="w-5 h-5 text-[var(--xedo-accent-fg)]" />
          <div>
            <p className="text-sm font-semibold">Stop After Current Song</p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
              Finish playing the active track and pause automatically
            </p>
          </div>
        </div>
      </button>

      {/* Custom Timer */}
      <form
        onSubmit={handleCustomSubmit}
        className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-3"
      >
        <label htmlFor="custom-sleep-min" className="block text-sm font-semibold text-[#0F0F16] dark:text-white">
          Custom Duration (minutes)
        </label>
        <div className="flex items-center gap-3">
          <input
            id="custom-sleep-min"
            type="number"
            min={1}
            max={480}
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            className="w-32 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/10 dark:border-white/10 px-3.5 py-2.5 text-sm font-mono text-[#0F0F16] dark:text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-5 py-2.5 text-sm font-semibold text-white min-h-[44px]"
          >
            Start Timer
          </button>
        </div>
      </form>
    </div>
  );
};
