import { AppLanguage } from '../types/media';

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getGreeting(lang: AppLanguage = 'en'): string {
  const hour = new Date().getHours();
  if (lang === 'ja') {
    if (hour < 12) return 'おはようございます';
    if (hour < 18) return 'こんにちは';
    return 'こんばんは';
  }
  if (lang === 'de') {
    if (hour < 12) return 'Guten Morgen';
    if (hour < 18) return 'Guten Tag';
    return 'Guten Abend';
  }
  if (lang === 'es') {
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  }
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function formatSampleRate(hz: number): string {
  if (!hz) return '44.1 kHz';
  const khz = hz / 1000;
  return `${Number.isInteger(khz) ? khz : khz.toFixed(1)} kHz`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export const NAV_LABELS: Record<
  AppLanguage,
  { home: string; music: string; videos: string; library: string; search: string; pureAudio: string }
> = {
  en: {
    home: 'Home',
    music: 'Music',
    videos: 'Videos',
    library: 'Library',
    search: 'Search',
    pureAudio: 'PURE AUDIO',
  },
  ja: {
    home: 'ホーム',
    music: '音楽',
    videos: 'ビデオ',
    library: 'ライブラリ',
    search: '検索',
    pureAudio: 'PURE AUDIO',
  },
  de: {
    home: 'Start',
    music: 'Musik',
    videos: 'Videos',
    library: 'Mediathek',
    search: 'Suchen',
    pureAudio: 'PURE AUDIO',
  },
  es: {
    home: 'Inicio',
    music: 'Música',
    videos: 'Videos',
    library: 'Biblioteca',
    search: 'Buscar',
    pureAudio: 'PURE AUDIO',
  },
};
