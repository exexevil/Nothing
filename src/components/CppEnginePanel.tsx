import React, { useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { CheckCircle2, Cpu, Download, Play, RefreshCw, Square, Terminal } from 'lucide-react';
import { useXedo } from '../context/XedoContext';

interface CppStatus {
  available: boolean;
  nativeAndroid?: boolean;
  engine?: string;
  compiler?: string;
  cppStandard?: string;
  sampleRate?: number;
  themeCount?: number;
}

interface CppTestCheck {
  name: string;
  passed: boolean;
  detail: string;
}

interface CppTestResult {
  passed: boolean;
  compiler: string;
  pureAudioBitExactDelta: number;
  pureAudioElapsedMs: number;
  eqActiveElapsedMs: number;
  framesProcessed: number;
  checks: CppTestCheck[];
}

interface CppRenderMetrics {
  pureAudioActive: boolean;
  eqBypassed: boolean;
  sampleRate: number;
  framesProcessed: number;
  elapsedMs: number;
  peakDbfs: number;
  rmsDbfs: number;
  pureAudioMaxDelta: number;
  spectrumBins: number[];
}

interface CppRenderResponse {
  metrics: CppRenderMetrics;
  wavBase64: string;
}

interface XedoCppNativePlugin {
  getStatus(): Promise<CppStatus>;
  runSelfTest(): Promise<CppTestResult>;
  renderWav(options: {
    pureAudioMode: boolean;
    bands: number[];
    bassBoost: number;
    trebleBoost: number;
    reverbMix: number;
    stereoWidth: number;
    freqHz: number;
    durationSec: number;
  }): Promise<CppRenderResponse>;
}

const XedoCpp = registerPlugin<XedoCppNativePlugin>('XedoCpp');

export const CppEnginePanel: React.FC = () => {
  const { settings, activePreset, notify } = useXedo();
  const [status, setStatus] = useState<CppStatus | null>(null);
  const [testResult, setTestResult] = useState<CppTestResult | null>(null);
  const [renderMetrics, setRenderMetrics] = useState<CppRenderMetrics | null>(null);
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [runningTest, setRunningTest] = useState(false);
  const [renderingWav, setRenderingWav] = useState(false);
  const [isAuditioning, setIsAuditioning] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      if (isNative) {
        try {
          const data = await XedoCpp.getStatus();
          if (active) setStatus(data);
          return;
        } catch {
          if (active) setStatus({ available: false, nativeAndroid: true });
          return;
        }
      }

      try {
        const res = await fetch('/api/cpp/status');
        if (!res.ok) throw new Error('Unavailable');
        const data = (await res.json()) as CppStatus;
        if (active) setStatus(data);
      } catch {
        if (active) setStatus({ available: false });
      }
    };

    void loadStatus();
    return () => {
      active = false;
    };
  }, [isNative]);

  useEffect(() => {
    return () => {
      if (wavUrl) URL.revokeObjectURL(wavUrl);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [wavUrl]);

  const handleRunTests = async () => {
    setRunningTest(true);
    try {
      let data: CppTestResult;
      if (isNative) {
        data = await XedoCpp.runSelfTest();
      } else {
        const res = await fetch('/api/cpp/test', { method: 'POST' });
        if (!res.ok) throw new Error('C++20 host unavailable');
        data = (await res.json()) as CppTestResult;
      }
      setTestResult(data);
      notify(data.passed ? 'C++20 DSP self-test passed' : 'C++20 test reported failure');
    } catch {
      notify('C++20 native bridge unavailable in offline static mode');
    } finally {
      setRunningTest(false);
    }
  };

  const handleRenderAudition = async () => {
    setRenderingWav(true);
    try {
      const payload = {
        pureAudioMode: settings.pureAudioMode,
        bands: activePreset.bands,
        bassBoost: activePreset.bassBoost,
        trebleBoost: activePreset.trebleBoost,
        reverbMix: activePreset.reverbMix,
        stereoWidth: activePreset.stereoWidth,
        freqHz: 220,
        durationSec: 2.2,
      };

      let data: CppRenderResponse;
      if (isNative) {
        data = await XedoCpp.renderWav(payload);
      } else {
        const res = await fetch('/api/cpp/render-wav', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Render failed');
        data = (await res.json()) as CppRenderResponse;
      }

      const binary = atob(data.wavBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      setWavUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setRenderMetrics(data.metrics);

      if (audioRef.current) {
        audioRef.current.pause();
      }
      const el = new Audio(url);
      audioRef.current = el;
      el.onended = () => setIsAuditioning(false);
      await el.play();
      setIsAuditioning(true);
      notify(
        settings.pureAudioMode
          ? 'Playing C++20 Pure Audio bit-exact WAV render'
          : `Playing C++20 DSP WAV (${activePreset.name})`
      );
    } catch {
      notify(
        isNative
          ? 'C++20 NDK render failed on device'
          : 'C++20 WAV render requires active local server bridge'
      );
    } finally {
      setRenderingWav(false);
    }
  };

  const stopAudition = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsAuditioning(false);
  };

  return (
    <section className="xedo-themed-surface rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--xedo-accent-soft)] text-[var(--xedo-accent-fg)] flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold font-display text-[#0F0F16] dark:text-white">
              C++20 Native Audio &amp; DSP Core
            </h3>
            <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-0.5">
              {status?.available
                ? `Connected · ${status.cppStandard} (${status.nativeAndroid ? 'Android NDK JNI' : `GCC ${status.compiler}`}) · Biquad 10-Band EQ & True-Bypass Engine`
                : 'Offline Client Mode · C++20 source core located in cpp/ (CMake + Makefile)'}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-mono shrink-0 ${
            status?.available
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'bg-[#F1F1F5] dark:bg-[#111118] text-[#52525E] dark:text-[#A1A1AA]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>
            {status?.available
              ? status.nativeAndroid
                ? 'Android NDK C++20 Ready'
                : 'C++20 Binary Ready'
              : 'Static Offline Fallback'}
          </span>
        </span>
      </div>

      {status?.available && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRunTests()}
            disabled={runningTest}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white px-4 py-2 text-xs font-medium min-h-[42px] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[var(--xedo-accent-fg)] ${runningTest ? 'animate-spin' : ''}`} />
            <span>{runningTest ? 'Running C++20 Tests…' : 'Run C++20 DSP Self-Test'}</span>
          </button>

          <button
            type="button"
            onClick={() => (isAuditioning ? stopAudition() : void handleRenderAudition())}
            disabled={renderingWav}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] text-[var(--xedo-cta-text)] px-4 py-2 text-xs font-semibold min-h-[42px] disabled:opacity-60"
          >
            {isAuditioning ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop C++20 Audition</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{renderingWav ? 'Rendering C++20 WAV…' : 'Audition C++20 DSP Render'}</span>
              </>
            )}
          </button>

          {wavUrl && (
            <a
              href={wavUrl}
              download={`xedo-cpp20-${settings.pureAudioMode ? 'pure-audio' : activePreset.id}.wav`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1F1F5] dark:bg-[#22222D] text-[#0F0F16] dark:text-white px-3.5 py-2 text-xs font-medium min-h-[42px]"
            >
              <Download className="w-3.5 h-3.5 text-[var(--xedo-accent-fg)]" />
              <span>Save WAV</span>
            </a>
          )}
        </div>
      )}

      {renderMetrics && (
        <div className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/6 dark:border-white/6 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#0F0F16] dark:text-white font-semibold">
              C++20 Render: {renderMetrics.pureAudioActive ? 'True-Bypass Pure Audio' : `Active DSP (${activePreset.name})`}
            </span>
            <span className="text-[var(--xedo-accent-fg)]">
              {renderMetrics.framesProcessed.toLocaleString()} frames in {renderMetrics.elapsedMs.toFixed(2)} ms · Peak{' '}
              {renderMetrics.peakDbfs.toFixed(1)} dBFS
            </span>
          </div>
          <div className="h-10 flex items-end gap-1 pt-1" aria-label="C++20 DFT 16-Band Spectrum">
            {renderMetrics.spectrumBins.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t-sm transition-all"
                style={{
                  height: `${Math.max(8, Math.round(val * 100))}%`,
                  backgroundColor: 'var(--xedo-accent-fg)',
                  opacity: 0.45 + val * 0.55,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {testResult && (
        <div className="rounded-xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/6 dark:border-white/6 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F0F16] dark:text-white">
              C++20 Verification Suite ({testResult.framesProcessed.toLocaleString()} stereo frames)
            </span>
            <span className="font-mono text-emerald-500">
              {testResult.passed ? '4 / 4 PASSED' : 'FAILED'}
            </span>
          </div>
          <div className="divide-y divide-black/6 dark:divide-white/6">
            {testResult.checks.map((chk) => (
              <div key={chk.name} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                <div className="flex items-center gap-2 text-[#0F0F16] dark:text-white">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${chk.passed ? 'text-emerald-500' : 'text-rose-500'}`} />
                  <span>{chk.name}</span>
                </div>
                <span className="font-mono text-[#52525E] dark:text-[#A1A1AA] text-right">
                  {chk.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
