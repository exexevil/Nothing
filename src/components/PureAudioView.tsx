import React from 'react';
import { ArrowLeft, CheckCircle2, Info, ShieldCheck, Sliders } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useXedo } from '../context/XedoContext';
import { formatSampleRate } from '../utils/formatters';
import { CppEnginePanel } from './CppEnginePanel';

export const PureAudioView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { settings, togglePureAudioMode, currentTrack, setLibrarySubScreen } = useXedo();
  const report = audioEngine.getSignalPathReport();

  const bypassedItems = [
    { label: '10-Band Equalizer', bypassed: report.eqBypassed },
    { label: 'Bass & Treble Boost', bypassed: report.bassTrebleBypassed },
    { label: 'Room Reverb & Echo', bypassed: report.reverbBypassed },
    { label: 'Virtual Surround / Spatializer', bypassed: report.spatialBypassed },
    { label: 'Auto Speed / Pitch Alteration', bypassed: report.playbackSpeedLocked },
    { label: 'App-Level Volume Normalization', bypassed: report.pureAudioActive },
    { label: 'Crossfade Mixing', bypassed: report.pureAudioActive },
  ];

  return (
    <div className="space-y-6 pb-8">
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
            Pure Audio Mode
          </h1>
          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA]">
            Direct uncolored signal path · Default ON for new installations
          </p>
        </div>
      </div>

      {/* Master Switch Card */}
      <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              settings.pureAudioMode
                ? 'bg-[var(--xedo-accent-soft)] text-[var(--xedo-accent-fg)]'
                : 'bg-black/5 dark:bg-white/10 text-[#52525E] dark:text-[#A1A1AA]'
            }`}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-display text-[#0F0F16] dark:text-white">
              {settings.pureAudioMode ? 'Pure Audio Mode is Active' : 'Pure Audio Mode is Off'}
            </h2>
            <p className="text-sm text-[#52525E] dark:text-[#A1A1AA] mt-1 max-w-xl">
              {settings.pureAudioMode
                ? 'XE DO has disconnected all app-level DSP filters. Audio routes directly from the decoder to the output stage at 1.00× unity gain.'
                : 'Custom equalizer and tone shaping nodes are currently active in the signal chain.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={settings.pureAudioMode}
          onClick={() => togglePureAudioMode()}
          className={`px-5 py-3 rounded-xl text-sm font-semibold transition-colors min-h-[48px] whitespace-nowrap shrink-0 ${
            settings.pureAudioMode
              ? 'bg-[var(--xedo-accent)] text-white hover:bg-[var(--xedo-accent-hover)]'
              : 'bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white border border-black/10 dark:border-white/15'
          }`}
        >
          {settings.pureAudioMode ? 'Turn Off' : 'Enable Pure Audio'}
        </button>
      </div>

      {/* Live Signal Graph Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
          <h3 className="text-base font-semibold font-display text-[#0F0F16] dark:text-white">
            Active Signal Chain
          </h3>
          <div className="space-y-2.5">
            {report.activeNodes.map((node, idx) => (
              <div
                key={node}
                className="flex items-center gap-3 rounded-xl bg-[#F1F1F5] dark:bg-[#111118] px-3.5 py-2.5 text-sm"
              >
                <span className="font-mono text-xs text-[var(--xedo-accent-fg)]">{String(idx + 1).padStart(2, '0')}</span>
                <span className="text-[#0F0F16] dark:text-white font-medium">{node}</span>
              </div>
            ))}
          </div>
          <p className="text-xs font-mono text-[#52525E] dark:text-[#A1A1AA]">
            Engine Sample Rate: {formatSampleRate(report.sampleRate)} · Source:{' '}
            {currentTrack ? `${currentTrack.format} (${formatSampleRate(currentTrack.sampleRate)})` : 'Idle'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold font-display text-[#0F0F16] dark:text-white">
              App Processing Bypass Matrix
            </h3>
            {!settings.pureAudioMode && (
              <button
                type="button"
                onClick={() => setLibrarySubScreen('equalizer')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--xedo-accent-fg)] hover:underline"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Open EQ</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-black/6 dark:divide-white/6">
            {bypassedItems.map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-[#0F0F16] dark:text-white">{item.label}</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-mono ${
                    item.bypassed ? 'text-[var(--xedo-accent-fg)]' : 'text-[#52525E] dark:text-[#A1A1AA]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{item.bypassed ? 'Bypassed' : 'Active'}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* C++20 Native Audio & DSP Core */}
      <CppEnginePanel />

      {/* Transparent Platform Processing Note */}
      <div className="rounded-2xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/8 dark:border-white/8 p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-[var(--xedo-accent-fg)] shrink-0 mt-0.5" />
        <div className="space-y-1.5 text-xs text-[#52525E] dark:text-[#A1A1AA] leading-relaxed">
          <p className="text-sm font-semibold text-[#0F0F16] dark:text-white">
            Honest Signal Transparency (Device & OS Mixer Limits)
          </p>
          <p>
            Pure Audio Mode guarantees zero app-level DSP coloring, resampling, transcoding, normalization, or spatialization inside XE DO. However, operating system audio mixers (Android AudioFlinger, iOS CoreAudio session routing, Bluetooth A2DP/AAC/LDAC codec compression, or browser audio engine output sample rates) operate below the application layer and cannot be claimed as bit-perfect hardware passthrough unless using a dedicated external USB-DAC exclusive driver.
          </p>
        </div>
      </div>
    </div>
  );
};
