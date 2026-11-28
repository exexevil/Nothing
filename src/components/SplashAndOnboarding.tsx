import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, FolderOpen, HardDrive, ShieldCheck, Sliders, Sparkles } from 'lucide-react';
import { useXedo } from '../context/XedoContext';
import { SEED_ARTWORK } from '../db/xedoDb';
import { BrandMark } from './BrandMark';

export const SplashScreen: React.FC = () => {
  const { showSplash, dismissSplash } = useXedo();
  if (!showSplash) return null;

  return (
    <div
      onClick={dismissSplash}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#09090D] text-white transition-opacity duration-500 cursor-pointer"
      role="status"
      aria-label="Loading XE DO"
    >
      <div className="relative flex items-center justify-center">
        <div className="absolute w-44 h-44 rounded-full bg-[var(--xedo-accent-soft)] blur-3xl" aria-hidden="true" />
        <img
          src={SEED_ARTWORK.appIcon}
          alt="XE DO emblem"
          referrerPolicy="no-referrer"
          className="relative w-24 h-24 rounded-3xl object-cover shadow-2xl border border-white/10"
        />
      </div>
      <h1 className="mt-6 text-3xl font-bold tracking-tight text-white font-display">XE DO</h1>
      <p className="mt-1.5 text-sm text-[#A1A1AA] tracking-wide">Your Music. Your World.</p>
    </div>
  );
};

export const OnboardingFlow: React.FC = () => {
  const { settings, updateSettings, importFiles } = useXedo();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  if (settings.onboardingCompleted && settings.permissionsGranted) return null;

  // If onboarding is done but permissions screen requested directly
  const activeStep = settings.onboardingCompleted && !settings.permissionsGranted ? 3 : step;

  const slides = [
    {
      icon: BrandMark,
      title: 'Offline Music, Uncompromised',
      subtitle: 'Your Music. Your World.',
      body: 'XE DO scans and stores your local music and video library directly on your device. No mandatory accounts, no cloud lock-in, and zero internet required.',
    },
    {
      icon: Sparkles,
      title: 'Pure Audio Mode by Default',
      subtitle: 'Direct Signal Architecture',
      body: 'Pure Audio Mode bypasses every app-level equalizer, bass boost, reverb, and spatial filter so your tracks play as faithfully as your device permits.',
    },
    {
      icon: Sliders,
      title: '10-Band Precision & Offline Video',
      subtitle: 'Optional Studio Shaping',
      body: 'Switch Pure Audio off whenever you want a custom 10-band EQ, bass shelf, room reverb, or dive into full-screen offline video playback.',
    },
  ];

  const handleImport = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImporting(true);
    await importFiles(files);
    setImporting(false);
    updateSettings({ onboardingCompleted: true, permissionsGranted: true });
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#09090D]/95 backdrop-blur-md p-4 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-[#111118] border border-white/10 p-6 sm:p-8 text-white shadow-2xl">
        {activeStep < 3 ? (
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BrandMark size={36} />
                <span className="font-display font-semibold tracking-tight text-lg">XE DO</span>
              </div>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-medium text-[#A1A1AA] hover:text-white min-h-[44px] px-2 transition-colors"
              >
                Skip
              </button>
            </div>

            <div className="mt-8">
              <p className="text-xs font-medium text-[var(--xedo-accent-fg)] tracking-wide">
                {slides[activeStep].subtitle}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight font-display text-white">
                {slides[activeStep].title}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
                {slides[activeStep].body}
              </p>
            </div>

            <div className="mt-8 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setStep(idx as 0 | 1 | 2)}
                    className={`h-2 rounded-full transition-all ${
                      activeStep === idx ? 'w-7 bg-[var(--xedo-accent)]' : 'w-2 bg-white/20'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStep((activeStep + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-5 py-3 text-sm font-semibold text-white transition-colors min-h-[44px]"
              >
                <span>{activeStep === 2 ? 'Continue' : 'Next'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--xedo-accent-soft)] flex items-center justify-center text-[var(--xedo-accent-fg)]">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold font-display text-white">Local Media Access</h2>
                <p className="text-xs text-[#A1A1AA]">100% offline · Files stay on your device</p>
              </div>
            </div>

            <p className="mt-4 text-sm text-[#A1A1AA] leading-relaxed">
              Select your local music or video files (MP3, WAV, FLAC, AAC, M4A, OGG, MP4, MOV, MKV) or scan a local folder. Your media is stored locally in private device storage and never uploaded.
            </p>

            <div className="mt-5 space-y-2.5 text-xs text-[#A1A1AA] border-t border-b border-white/10 py-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[var(--xedo-accent-fg)] shrink-0" />
                <span>Zero network tracking, no accounts, and no background uploads</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--xedo-accent-fg)] shrink-0" />
                <span>Pure Audio Mode is active by default (all EQ/FX bypassed)</span>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="audio/*,video/*,.mp3,.wav,.flac,.aac,.m4a,.ogg,.opus,.mp4,.mkv,.mov,.avi,.webm"
              className="hidden"
              onChange={(e) => handleImport(e.target.files)}
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
              className="hidden"
              onChange={(e) => handleImport(e.target.files)}
            />

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-3 text-sm font-semibold text-white transition-colors min-h-[48px]"
              >
                <FolderOpen className="w-4 h-4" />
                <span>{importing ? 'Importing…' : 'Import Audio / Video'}</span>
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#191922] hover:bg-[#22222D] border border-white/10 px-4 py-3 text-sm font-medium text-white transition-colors min-h-[48px]"
              >
                <HardDrive className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
                <span>Scan Music Folder</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => updateSettings({ onboardingCompleted: true, permissionsGranted: true })}
              className="mt-3 w-full min-h-[44px] rounded-xl text-sm font-medium text-[#A1A1AA] hover:text-white hover:bg-white/5 transition-colors"
            >
              Continue with Built-In Studio Masters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
