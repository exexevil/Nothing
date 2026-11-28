import { EQ_FREQUENCIES, EqualizerPreset, Track } from '../types/media';
import { getBundledAudioUrl } from './offlineMediaFactory';

export interface SignalPathReport {
  pureAudioActive: boolean;
  sampleRate: number;
  eqBypassed: boolean;
  bassTrebleBypassed: boolean;
  reverbBypassed: boolean;
  spatialBypassed: boolean;
  playbackSpeedLocked: boolean;
  activeNodes: string[];
}

function createRoomImpulse(ctx: AudioContext, durationSec = 1.35, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
  }
  return impulse;
}

class XedoAudioEngine {
  private audio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private bassFilter: BiquadFilterNode | null = null;
  private trebleFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private crossGainL: GainNode | null = null;
  private crossGainR: GainNode | null = null;

  private activeBlobUrl: string | null = null;
  private currentTrack: Track | null = null;
  private isPureMode = true;
  private currentPreset: EqualizerPreset | null = null;
  private currentSpeed = 1.0;

  private onEndedCallback: (() => void) | null = null;
  private onTimeUpdateCallback: ((pos: number, dur: number) => void) | null = null;
  private onPlayStateChangeCallback: ((playing: boolean) => void) | null = null;
  private onErrorCallback: ((message: string) => void) | null = null;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.audio.crossOrigin = 'anonymous';
    this.audio.setAttribute('playsinline', '');
    this.audio.setAttribute('x-webkit-airplay', 'allow');

    this.audio.addEventListener('ended', () => {
      this.onEndedCallback?.();
    });

    this.audio.addEventListener('timeupdate', () => {
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : this.currentTrack?.duration || 0;
      this.onTimeUpdateCallback?.(this.audio.currentTime, dur);
      this.updatePositionState();
    });

    this.audio.addEventListener('play', () => {
      this.onPlayStateChangeCallback?.(true);
      this.updateMediaSessionState('playing');
    });

    this.audio.addEventListener('pause', () => {
      this.onPlayStateChangeCallback?.(false);
      this.updateMediaSessionState('paused');
    });

    this.audio.addEventListener('error', () => {
      this.onErrorCallback?.('Unable to decode this audio file on this device.');
    });
  }

  private ensureAudioGraph() {
    if (this.ctx) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx({ latencyHint: 'playback' });
    this.ctx = ctx;

    this.source = ctx.createMediaElementSource(this.audio);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.8;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 1.0;

    // 10-band Peaking Equalizer
    this.eqFilters = EQ_FREQUENCIES.map((freq, idx) => {
      const filter = ctx.createBiquadFilter();
      filter.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = 1.25;
      filter.gain.value = 0;
      return filter;
    });

    // Dedicated Bass Boost & Treble Adjustment
    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 85;
    this.bassFilter.gain.value = 0;

    this.trebleFilter = ctx.createBiquadFilter();
    this.trebleFilter.type = 'highshelf';
    this.trebleFilter.frequency.value = 8500;
    this.trebleFilter.gain.value = 0;

    // Subtle stereo width / cross-channel enhancer
    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);
    this.crossGainL = ctx.createGain();
    this.crossGainR = ctx.createGain();
    this.crossGainL.gain.value = 0;
    this.crossGainR.gain.value = 0;

    // Room reverb wet/dry bus
    this.dryGain = ctx.createGain();
    this.wetGain = ctx.createGain();
    this.dryGain.gain.value = 1;
    this.wetGain.gain.value = 0;
    this.convolver = ctx.createConvolver();
    this.convolver.buffer = createRoomImpulse(ctx);

    this.rebuildConnections();
  }

  private rebuildConnections() {
    if (!this.ctx || !this.source || !this.analyser || !this.masterGain) return;

    // Cleanly disconnect every node before wiring either Pure Path or DSP Path
    try {
      this.source.disconnect();
      this.eqFilters.forEach((f) => f.disconnect());
      this.bassFilter?.disconnect();
      this.trebleFilter?.disconnect();
      this.splitter?.disconnect();
      this.merger?.disconnect();
      this.crossGainL?.disconnect();
      this.crossGainR?.disconnect();
      this.dryGain?.disconnect();
      this.wetGain?.disconnect();
      this.convolver?.disconnect();
      this.analyser.disconnect();
      this.masterGain.disconnect();
    } catch {
      // ignore disconnect errors on first init
    }

    if (this.isPureMode) {
      // PURE AUDIO MODE: Complete bypass of all EQ, Bass, Treble, Reverb, and Spatial nodes.
      // Signal goes directly Source -> Passive FFT Analyser -> Unity Gain -> Output.
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.audio.playbackRate = 1.0;
      this.audio.preservesPitch = true;

      this.source.connect(this.analyser);
      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      return;
    }

    // CUSTOM DSP MODE: Route through 10-band EQ -> Bass -> Treble -> Stereo Matrix -> Reverb -> Analyser
    let head: AudioNode = this.source;

    for (const filter of this.eqFilters) {
      head.connect(filter);
      head = filter;
    }

    if (this.bassFilter) {
      head.connect(this.bassFilter);
      head = this.bassFilter;
    }

    if (this.trebleFilter) {
      head.connect(this.trebleFilter);
      head = this.trebleFilter;
    }

    if (this.splitter && this.merger && this.crossGainL && this.crossGainR) {
      head.connect(this.splitter);
      // Direct L -> L, R -> R
      this.splitter.connect(this.merger, 0, 0);
      this.splitter.connect(this.merger, 1, 1);
      // Inverted crossfeed for subtle stereo widening when stereoWidth > 0
      this.splitter.connect(this.crossGainL, 1);
      this.splitter.connect(this.crossGainR, 0);
      this.crossGainL.connect(this.merger, 0, 0);
      this.crossGainR.connect(this.merger, 0, 1);
      head = this.merger;
    }

    if (this.dryGain && this.wetGain && this.convolver) {
      head.connect(this.dryGain);
      head.connect(this.convolver);
      this.convolver.connect(this.wetGain);

      this.dryGain.connect(this.analyser);
      this.wetGain.connect(this.analyser);
    } else {
      head.connect(this.analyser);
    }

    this.analyser.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.audio.playbackRate = this.currentSpeed;
    this.applyPresetParameters();
  }

  private applyPresetParameters() {
    if (!this.ctx || this.isPureMode || !this.currentPreset) return;
    const t = this.ctx.currentTime;

    this.eqFilters.forEach((filter, idx) => {
      const gain = this.currentPreset?.bands[idx] ?? 0;
      filter.gain.setTargetAtTime(gain, t, 0.02);
    });

    if (this.bassFilter) {
      this.bassFilter.gain.setTargetAtTime(this.currentPreset.bassBoost, t, 0.02);
    }

    if (this.trebleFilter) {
      this.trebleFilter.gain.setTargetAtTime(this.currentPreset.trebleBoost, t, 0.02);
    }

    if (this.dryGain && this.wetGain) {
      const wet = Math.max(0, Math.min(0.5, this.currentPreset.reverbMix));
      this.wetGain.gain.setTargetAtTime(wet, t, 0.02);
      this.dryGain.gain.setTargetAtTime(1 - wet * 0.35, t, 0.02);
    }

    if (this.crossGainL && this.crossGainR) {
      const width = Math.max(0, Math.min(1, this.currentPreset.stereoWidth));
      // Negative crossfeed widens stereo image slightly
      const cross = -width * 0.28;
      this.crossGainL.gain.setTargetAtTime(cross, t, 0.02);
      this.crossGainR.gain.setTargetAtTime(cross, t, 0.02);
    }
  }

  setCallbacks(callbacks: {
    onEnded: () => void;
    onTimeUpdate: (pos: number, dur: number) => void;
    onPlayStateChange: (playing: boolean) => void;
    onError: (msg: string) => void;
  }) {
    this.onEndedCallback = callbacks.onEnded;
    this.onTimeUpdateCallback = callbacks.onTimeUpdate;
    this.onPlayStateChangeCallback = callbacks.onPlayStateChange;
    this.onErrorCallback = callbacks.onError;
  }

  configureMediaSessionHandlers(handlers: {
    onPlay: () => void;
    onPause: () => void;
    onNext: () => void;
    onPrevious: () => void;
    onSeekTo: (time: number) => void;
  }) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', handlers.onPlay);
      navigator.mediaSession.setActionHandler('pause', handlers.onPause);
      navigator.mediaSession.setActionHandler('nexttrack', handlers.onNext);
      navigator.mediaSession.setActionHandler('previoustrack', handlers.onPrevious);
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          handlers.onSeekTo(details.seekTime);
        }
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        this.seek(Math.max(0, this.audio.currentTime - 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        this.seek(Math.min(this.audio.duration || 0, this.audio.currentTime + 10));
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.pause();
        this.seek(0);
        this.updateMediaSessionState('none');
      });
    } catch {
      // Some browsers omit specific actions
    }
  }

  private updateMediaSessionMetadata(track: Track) {
    if (!('mediaSession' in navigator)) return;
    try {
      const artwork: MediaImage[] = track.artworkUrl
        ? [
            {
              src: track.artworkUrl,
              sizes: '512x512',
              type: track.artworkUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg',
            },
          ]
        : [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          ];
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork,
      });
    } catch {
      // ignore metadata failure
    }
  }

  private updateMediaSessionState(state: 'playing' | 'paused' | 'none') {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // ignore
    }
  }

  private updatePositionState() {
    if (!('mediaSession' in navigator) || !('setPositionState' in navigator.mediaSession)) return;
    if (!Number.isFinite(this.audio.duration) || this.audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: this.audio.duration,
        playbackRate: this.audio.playbackRate,
        position: Math.min(this.audio.currentTime, this.audio.duration),
      });
    } catch {
      // ignore out-of-range sync transient
    }
  }

  async loadTrack(track: Track, startPosition = 0, autoPlay = false) {
    this.ensureAudioGraph();
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume().catch(() => undefined);
    }

    if (this.activeBlobUrl) {
      URL.revokeObjectURL(this.activeBlobUrl);
      this.activeBlobUrl = null;
    }

    this.currentTrack = track;
    let srcUrl = '';

    if (track.sourceType === 'imported' && track.fileBlob) {
      srcUrl = URL.createObjectURL(track.fileBlob);
      this.activeBlobUrl = srcUrl;
    } else if (track.bundledPresetId) {
      srcUrl = getBundledAudioUrl(track.bundledPresetId);
    }

    if (!srcUrl) {
      this.onErrorCallback?.('Audio source file is missing.');
      return;
    }

    this.audio.src = srcUrl;
    this.audio.load();

    if (startPosition > 0) {
      const setPos = () => {
        if (Number.isFinite(this.audio.duration) && startPosition < this.audio.duration) {
          this.audio.currentTime = startPosition;
        }
        this.audio.removeEventListener('loadedmetadata', setPos);
      };
      this.audio.addEventListener('loadedmetadata', setPos);
    }

    this.audio.playbackRate = this.isPureMode ? 1.0 : this.currentSpeed;
    this.updateMediaSessionMetadata(track);

    if (autoPlay) {
      await this.play();
    }
  }

  async play() {
    this.ensureAudioGraph();
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume().catch(() => undefined);
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    }
    try {
      await this.audio.play();
    } catch {
      // Autoplay blocked until user gesture
    }
  }

  pause() {
    this.audio.pause();
  }

  async fadeOutAndPause(durationSec = 1.2) {
    if (this.ctx && this.masterGain && !this.audio.paused) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.001, now + durationSec);
      await new Promise((res) => setTimeout(res, durationSec * 1000));
      this.audio.pause();
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    } else {
      this.audio.pause();
    }
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    const max = Number.isFinite(this.audio.duration) ? this.audio.duration : seconds;
    this.audio.currentTime = Math.max(0, Math.min(seconds, max));
  }

  setPureAudioMode(enabled: boolean) {
    this.isPureMode = enabled;
    if (this.ctx) {
      this.rebuildConnections();
    } else {
      if (enabled) {
        this.audio.playbackRate = 1.0;
      } else {
        this.audio.playbackRate = this.currentSpeed;
      }
    }
  }

  setEqPreset(preset: EqualizerPreset) {
    this.currentPreset = preset;
    this.applyPresetParameters();
  }

  setPlaybackSpeed(speed: number) {
    this.currentSpeed = speed;
    if (!this.isPureMode) {
      this.audio.playbackRate = speed;
      this.audio.preservesPitch = true;
    } else {
      this.audio.playbackRate = 1.0;
    }
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  getSignalPathReport(): SignalPathReport {
    const sampleRate = this.ctx?.sampleRate || this.currentTrack?.sampleRate || 44100;
    if (this.isPureMode) {
      return {
        pureAudioActive: true,
        sampleRate,
        eqBypassed: true,
        bassTrebleBypassed: true,
        reverbBypassed: true,
        spatialBypassed: true,
        playbackSpeedLocked: true,
        activeNodes: [
          'Decoded PCM Audio Stream',
          'Passive FFT Tap (Read-Only)',
          'Unity Gain Output (1.00×)',
          'System Audio Output Device',
        ],
      };
    }

    return {
      pureAudioActive: false,
      sampleRate,
      eqBypassed: false,
      bassTrebleBypassed: false,
      reverbBypassed: (this.currentPreset?.reverbMix ?? 0) === 0,
      spatialBypassed: (this.currentPreset?.stereoWidth ?? 0) === 0,
      playbackSpeedLocked: false,
      activeNodes: [
        'Decoded PCM Audio Stream',
        '10-Band Peaking EQ (31Hz–16kHz)',
        'Bass & Treble Shelf Filters',
        'Stereo Width & Room Reverb Bus',
        'Output Gain & System Audio Device',
      ],
    };
  }

  isPlaying(): boolean {
    return !this.audio.paused;
  }
}

export const audioEngine = new XedoAudioEngine();
