import React, { useState } from 'react';
import { ArrowLeft, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { EQ_FREQUENCIES } from '../types/media';

const FREQ_LABELS = ['31', '62', '125', '250', '500', '1K', '2K', '4K', '8K', '16K'];

export const EqualizerView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const {
    settings,
    togglePureAudioMode,
    eqPresets,
    activePreset,
    selectEqPreset,
    updateActiveEqValues,
    saveCustomEqPreset,
    deleteCustomEqPreset,
    updateSettings,
  } = useXedo();

  const [newPresetName, setNewPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);

  const disabled = settings.pureAudioMode;

  const handleBandChange = (idx: number, val: number) => {
    const nextBands = [...activePreset.bands];
    nextBands[idx] = val;
    updateActiveEqValues({ bands: nextBands });
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) return;
    saveCustomEqPreset(newPresetName);
    setNewPresetName('');
    setSavingPreset(false);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              Equalizer & Tone
            </h1>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
              10-band parametric shaping · {activePreset.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => togglePureAudioMode()}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium border transition-colors min-h-[44px] whitespace-nowrap ${
            settings.pureAudioMode
              ? 'bg-[var(--xedo-accent-soft)] border-[var(--xedo-accent-border)] text-[var(--xedo-accent-fg)]'
              : 'bg-[#F1F1F5] dark:bg-[#191922] border-black/10 dark:border-white/10 text-[#0F0F16] dark:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{settings.pureAudioMode ? 'Pure Audio ON (Bypassed)' : 'Pure Audio OFF (EQ Active)'}</span>
        </button>
      </div>

      {/* Pure Audio Bypass Notice */}
      {disabled && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[var(--xedo-accent-soft)] border border-[var(--xedo-accent-border)] p-4">
          <div>
            <p className="text-sm font-semibold text-[#0F0F16] dark:text-white">
              Pure Audio Mode is currently bypassing all EQ and sound effects
            </p>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
              Turn Pure Audio Mode off to route audio through the 10-band equalizer, bass boost, and treble filters.
            </p>
          </div>
          <button
            type="button"
            onClick={() => togglePureAudioMode(false)}
            className="rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 min-h-[44px]"
          >
            Enable Custom EQ
          </button>
        </div>
      )}

      {/* Presets Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F0F16] dark:text-white">Presets</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => selectEqPreset('flat')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525E] dark:text-[#A1A1AA] hover:text-[#0F0F16] dark:hover:text-white disabled:opacity-40 min-h-[36px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Flat</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setSavingPreset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1F1F5] dark:bg-[#191922] px-3 py-1.5 text-xs font-medium text-[var(--xedo-accent-fg)] disabled:opacity-40 min-h-[36px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Profile</span>
            </button>
          </div>
        </div>

        {savingPreset && (
          <form onSubmit={handleSavePreset} className="flex items-center gap-2">
            <input
              type="text"
              required
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="Custom profile name (e.g. Studio Headphones)"
              className="flex-1 rounded-xl bg-white dark:bg-[#191922] border border-black/10 dark:border-white/10 px-3.5 py-2 text-sm text-[#0F0F16] dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--xedo-accent)] px-4 py-2 text-sm font-semibold text-white min-h-[40px]"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setSavingPreset(false)}
              className="rounded-xl bg-black/5 dark:bg-white/10 px-3 py-2 text-sm text-[#0F0F16] dark:text-white min-h-[40px]"
            >
              Cancel
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          {eqPresets.map((preset) => {
            const active = preset.id === activePreset.id;
            return (
              <div key={preset.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => selectEqPreset(preset.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors min-h-[40px] disabled:opacity-40 ${
                    active
                      ? 'bg-[var(--xedo-accent)] text-white'
                      : 'bg-[#F1F1F5] dark:bg-[#191922] text-[#0F0F16] dark:text-white border border-black/8 dark:border-white/8'
                  }`}
                >
                  {preset.name}
                </button>
                {!preset.isBuiltIn && preset.id !== 'custom-live' && (
                  <button
                    type="button"
                    aria-label={`Delete ${preset.name}`}
                    onClick={() => deleteCustomEqPreset(preset.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 10-Band EQ Grid */}
      <div
        className={`rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 transition-opacity ${
          disabled ? 'opacity-45 pointer-events-none' : ''
        }`}
      >
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-3">
          {EQ_FREQUENCIES.map((freq, idx) => {
            const val = activePreset.bands[idx] ?? 0;
            return (
              <div key={freq} className="flex flex-col items-center gap-2">
                <span className="text-[11px] font-mono tabular-nums text-[var(--xedo-accent-fg)]">
                  {val > 0 ? `+${val}` : val}dB
                </span>
                <div className="h-36 flex items-center justify-center">
                  <input
                    type="range"
                    aria-label={`${freq} Hz gain`}
                    min={-12}
                    max={12}
                    step={0.5}
                    value={val}
                    onChange={(e) => handleBandChange(idx, parseFloat(e.target.value))}
                    className="xedo-slider w-32 -rotate-90"
                    style={{
                      background: 'rgba(161, 161, 170, 0.25)',
                      height: '4px',
                      borderRadius: '9999px',
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono text-[#52525E] dark:text-[#A1A1AA]">
                  {FREQ_LABELS[idx]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bass Boost, Treble, Reverb, Stereo Width & Speed */}
      <div
        className={`grid grid-cols-1 md:grid-cols-2 gap-4 transition-opacity ${
          disabled ? 'opacity-45 pointer-events-none' : ''
        }`}
      >
        <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-[#0F0F16] dark:text-white">Bass Boost (85 Hz Shelf)</span>
              <span className="font-mono tabular-nums text-[var(--xedo-accent-fg)]">+{activePreset.bassBoost} dB</span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={activePreset.bassBoost}
              onChange={(e) => updateActiveEqValues({ bassBoost: parseFloat(e.target.value) })}
              className="w-full xedo-slider"
              style={{ background: 'rgba(161,161,170,0.28)', height: '4px', borderRadius: '9999px' }}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-[#0F0F16] dark:text-white">Treble Adjustment (8.5 kHz Shelf)</span>
              <span className="font-mono tabular-nums text-[var(--xedo-accent-fg)]">
                {activePreset.trebleBoost > 0 ? `+${activePreset.trebleBoost}` : activePreset.trebleBoost} dB
              </span>
            </div>
            <input
              type="range"
              min={-6}
              max={12}
              step={0.5}
              value={activePreset.trebleBoost}
              onChange={(e) => updateActiveEqValues({ trebleBoost: parseFloat(e.target.value) })}
              className="w-full xedo-slider"
              style={{ background: 'rgba(161,161,170,0.28)', height: '4px', borderRadius: '9999px' }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-[#0F0F16] dark:text-white">Room Reverb Ambience</span>
              <span className="font-mono tabular-nums text-[var(--xedo-accent-fg)]">
                {Math.round(activePreset.reverbMix * 200)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.02}
              value={activePreset.reverbMix}
              onChange={(e) => updateActiveEqValues({ reverbMix: parseFloat(e.target.value) })}
              className="w-full xedo-slider"
              style={{ background: 'rgba(161,161,170,0.28)', height: '4px', borderRadius: '9999px' }}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-[#0F0F16] dark:text-white">Stereo Width & Speed ({settings.playbackSpeed.toFixed(2)}×)</span>
              <span className="font-mono tabular-nums text-[var(--xedo-accent-fg)]">
                {Math.round(activePreset.stereoWidth * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={activePreset.stereoWidth}
              onChange={(e) => updateActiveEqValues({ stereoWidth: parseFloat(e.target.value) })}
              className="w-full xedo-slider mb-3"
              style={{ background: 'rgba(161,161,170,0.28)', height: '4px', borderRadius: '9999px' }}
            />
            <div className="flex items-center gap-1.5">
              {[0.75, 1.0, 1.25, 1.5].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => updateSettings({ playbackSpeed: spd })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono ${
                    settings.playbackSpeed === spd
                      ? 'bg-[var(--xedo-accent)] text-white'
                      : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#52525E] dark:text-[#A1A1AA]'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
