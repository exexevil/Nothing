/**
 * Offline Lossless PCM WAV & Procedural Studio Media Factory.
 * Generates genuine 44.1kHz 16-bit stereo WAV audio streams locally with zero network dependency
 * so all playback, seeking, Pure Audio bypass, and 10-band EQ DSP work immediately out of the box.
 */

interface SynthTrackProfile {
  id: string;
  duration: number;
  bpm: number;
  chords: number[][];
  bassNotes: number[];
  style: 'rhodes' | 'pulse' | 'acoustic' | 'dub' | 'cello' | 'jazz';
}

const PROFILES: Record<string, SynthTrackProfile> = {
  nocturne_1: {
    id: 'nocturne_1',
    duration: 28,
    bpm: 84,
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
    ],
    bassNotes: [55.0, 43.65, 49.0, 41.2],
    style: 'rhodes',
  },
  nocturne_2: {
    id: 'nocturne_2',
    duration: 26,
    bpm: 92,
    chords: [
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
      [174.61, 220.0, 261.63, 349.23], // F6
      [146.83, 174.61, 220.0, 261.63], // Dm7
    ],
    bassNotes: [49.0, 38.89, 43.65, 36.71],
    style: 'cello',
  },
  horizon_1: {
    id: 'horizon_1',
    duration: 26,
    bpm: 108,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ],
    bassNotes: [65.41, 55.0, 43.65, 49.0],
    style: 'acoustic',
  },
  analog_1: {
    id: 'analog_1',
    duration: 24,
    bpm: 118,
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [130.81, 196.0, 246.94, 293.66], // Cmaj9
      [116.54, 174.61, 220.0, 261.63], // Bbmaj7
      [110.0, 164.81, 207.65, 261.63], // Am/A7alt
    ],
    bassNotes: [36.71, 32.7, 29.14, 27.5],
    style: 'pulse',
  },
  monolith_1: {
    id: 'monolith_1',
    duration: 28,
    bpm: 100,
    chords: [
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [123.47, 146.83, 185.0, 220.0], // Bm7
    ],
    bassNotes: [41.2, 36.71, 32.7, 30.87],
    style: 'dub',
  },
  horizon_2: {
    id: 'horizon_2',
    duration: 24,
    bpm: 96,
    chords: [
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [174.61, 220.0, 261.63, 311.13], // F7
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
    ],
    bassNotes: [58.27, 49.0, 43.65, 38.89],
    style: 'jazz',
  },
};

const cachedAudioUrls = new Map<string, string>();

function encodeWavStereo(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const numSamples = left.length;
  const buffer = new ArrayBuffer(44 + numSamples * 4);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 2, true); // Stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true); // byte rate
  view.setUint16(32, 4, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 4, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function getBundledAudioUrl(presetId: string): string {
  const existing = cachedAudioUrls.get(presetId);
  if (existing) return existing;

  const profile = PROFILES[presetId] ?? PROFILES.nocturne_1;
  const sampleRate = 44100;
  const totalSamples = Math.floor(profile.duration * sampleRate);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const beatDuration = 60 / profile.bpm;
  const barDuration = beatDuration * 4;
  const twoPi = Math.PI * 2;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barDuration) % profile.chords.length;
    const barTime = t % barDuration;
    const beatTime = t % beatDuration;
    const chord = profile.chords[barIdx];
    const bassFreq = profile.bassNotes[barIdx];

    // Smooth global fade in/out
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (profile.duration - t) / 1.2);
    const masterEnv = fadeIn * fadeOut;

    // Chord envelope per bar
    const chordEnv = Math.min(1, barTime / 0.08) * Math.exp(-barTime * 0.45);

    let l = 0;
    let r = 0;

    // Warm harmonic chord voices with subtle stereo spread & overtones
    for (let v = 0; v < chord.length; v++) {
      const f = chord[v];
      const pan = (v / (chord.length - 1)) * 0.7 - 0.35; // -0.35 to +0.35
      let voice =
        Math.sin(twoPi * f * t) * 0.55 +
        Math.sin(twoPi * f * 2 * t) * 0.16 +
        Math.sin(twoPi * f * 3 * t) * 0.06;

      if (profile.style === 'rhodes') {
        const bell = Math.exp(-barTime * 6.5) * Math.sin(twoPi * f * 4 * t) * 0.18;
        const trem = 0.85 + 0.15 * Math.sin(twoPi * 3.2 * t);
        voice = (voice + bell) * trem;
      } else if (profile.style === 'pulse') {
        const gate = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(twoPi * (t / (beatDuration * 0.5))), 2);
        voice = (voice + Math.sin(twoPi * f * 1.5 * t) * 0.12) * gate;
      } else if (profile.style === 'acoustic') {
        const pluckDelay = v * 0.14;
        const localT = Math.max(0, barTime - pluckDelay);
        const pluckEnv = barTime >= pluckDelay ? Math.exp(-localT * 2.2) : 0;
        voice = (Math.sin(twoPi * f * t) + 0.3 * Math.sin(twoPi * f * 2 * t)) * pluckEnv * 0.85;
      } else if (profile.style === 'dub') {
        const stabPhase = barTime % (beatDuration * 1.5);
        const stabEnv = Math.exp(-stabPhase * 4.5);
        voice = (Math.sin(twoPi * f * t) + 0.25 * Math.sin(twoPi * f * 2 * t)) * (0.25 + 0.75 * stabEnv);
      } else if (profile.style === 'cello') {
        const vibrato = Math.sin(twoPi * 4.6 * t) * 0.004;
        voice =
          (Math.sin(twoPi * f * (1 + vibrato) * t) * 0.6 +
            Math.sin(twoPi * f * 2 * t) * 0.22 +
            Math.sin(twoPi * f * 3 * t) * 0.1) *
          Math.min(1, barTime / 0.35);
      } else if (profile.style === 'jazz') {
        const compEnv = Math.exp(-(barTime % (beatDuration * 2)) * 2.4);
        voice = (Math.sin(twoPi * f * t) + 0.2 * Math.sin(twoPi * f * 2 * t)) * (0.35 + 0.65 * compEnv);
      }

      l += voice * chordEnv * (0.5 - pan * 0.5) * 0.22;
      r += voice * chordEnv * (0.5 + pan * 0.5) * 0.22;
    }

    // Sub & mid bass foundation (gives Bass Boost & EQ bands real energy to sculpt!)
    const bassEnv = Math.min(1, beatTime / 0.025) * Math.exp(-beatTime * 1.6);
    const bassWave =
      (Math.sin(twoPi * bassFreq * t) * 0.72 + Math.sin(twoPi * bassFreq * 2 * t) * 0.28) *
      (profile.style === 'pulse' || profile.style === 'dub' ? bassEnv : 0.65 * chordEnv + 0.35);
    l += bassWave * 0.26;
    r += bassWave * 0.26;

    // Gentle high-frequency arpeggio sparkle (gives 4kHz–16kHz EQ bands real harmonic content)
    const stepIdx = Math.floor(t / (beatDuration * 0.5)) % chord.length;
    const arpFreq = chord[stepIdx] * 2;
    const stepTime = t % (beatDuration * 0.5);
    const arpEnv = Math.exp(-stepTime * 8.5);
    const arpSig =
      (Math.sin(twoPi * arpFreq * t) * 0.7 + Math.sin(twoPi * arpFreq * 2 * t) * 0.25) * arpEnv * 0.08;
    const arpPan = stepIdx % 2 === 0 ? -0.35 : 0.35;
    l += arpSig * (0.5 - arpPan * 0.5);
    r += arpSig * (0.5 + arpPan * 0.5);

    // Subtle percussive transient on beat 1 and 3 for rhythmic pulse
    if (profile.style === 'pulse' || profile.style === 'dub') {
      const kickEnv = beatTime < 0.14 ? Math.exp(-beatTime * 28) : 0;
      const kickFreq = 45 + 90 * Math.exp(-beatTime * 35);
      const kick = Math.sin(twoPi * kickFreq * beatTime) * kickEnv * 0.28;
      l += kick;
      r += kick;
    }

    left[i] = Math.tanh(l * masterEnv);
    right[i] = Math.tanh(r * masterEnv);
  }

  const blob = encodeWavStereo(left, right, sampleRate);
  const url = URL.createObjectURL(blob);
  cachedAudioUrls.set(presetId, url);
  return url;
}
