import { Track, VideoItem } from '../types/media';

const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'opus', 'weba']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'mkv', 'mov', 'avi', 'webm', 'm4v']);

export function getExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function isSupportedAudioFile(file: File): boolean {
  const ext = getExtension(file.name);
  return file.type.startsWith('audio/') || AUDIO_EXTENSIONS.has(ext);
}

export function isSupportedVideoFile(file: File): boolean {
  const ext = getExtension(file.name);
  return file.type.startsWith('video/') || VIDEO_EXTENSIONS.has(ext);
}

interface ParsedTags {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  artworkDataUrl?: string;
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const encoding = bytes[0];
  const payload = bytes.slice(1);
  try {
    if (encoding === 0) {
      return new TextDecoder('iso-8859-1').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 1 || encoding === 2) {
      return new TextDecoder(encoding === 1 ? 'utf-16' : 'utf-16be')
        .decode(payload)
        .replace(/\0/g, '')
        .trim();
    }
    return new TextDecoder('utf-8').decode(payload).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

function uint8ToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mime || 'image/jpeg'};base64,${btoa(binary)}`;
}

async function parseId3v2Tags(file: File): Promise<ParsedTags> {
  const tags: ParsedTags = {};
  try {
    const headerBuf = await file.slice(0, 10).arrayBuffer();
    const header = new Uint8Array(headerBuf);
    if (header[0] !== 0x49 || header[1] !== 0x44 || header[2] !== 0x33) {
      return tags;
    }
    const version = header[3];
    const tagSize =
      ((header[6] & 0x7f) << 21) |
      ((header[7] & 0x7f) << 14) |
      ((header[8] & 0x7f) << 7) |
      (header[9] & 0x7f);

    const readLimit = Math.min(tagSize + 10, 2 * 1024 * 1024);
    const body = new Uint8Array(await file.slice(10, readLimit).arrayBuffer());
    let offset = 0;

    while (offset + 10 < body.length) {
      const frameId = String.fromCharCode(
        body[offset],
        body[offset + 1],
        body[offset + 2],
        body[offset + 3]
      );
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      let frameSize = 0;
      if (version === 4) {
        frameSize =
          ((body[offset + 4] & 0x7f) << 21) |
          ((body[offset + 5] & 0x7f) << 14) |
          ((body[offset + 6] & 0x7f) << 7) |
          (body[offset + 7] & 0x7f);
      } else {
        frameSize =
          (body[offset + 4] << 24) |
          (body[offset + 5] << 16) |
          (body[offset + 6] << 8) |
          body[offset + 7];
      }

      if (frameSize <= 0 || offset + 10 + frameSize > body.length) break;
      const frameData = body.slice(offset + 10, offset + 10 + frameSize);

      if (frameId === 'TIT2') tags.title = decodeTextFrame(frameData);
      else if (frameId === 'TPE1') tags.artist = decodeTextFrame(frameData);
      else if (frameId === 'TALB') tags.album = decodeTextFrame(frameData);
      else if (frameId === 'TCON') tags.genre = decodeTextFrame(frameData);
      else if (frameId === 'APIC' && !tags.artworkDataUrl) {
        const encoding = frameData[0];
        let cursor = 1;
        let mime = '';
        while (cursor < frameData.length && frameData[cursor] !== 0) {
          mime += String.fromCharCode(frameData[cursor]);
          cursor++;
        }
        cursor++; // skip null
        cursor++; // skip picture type
        if (encoding === 1 || encoding === 2) {
          while (cursor + 1 < frameData.length && !(frameData[cursor] === 0 && frameData[cursor + 1] === 0)) {
            cursor += 2;
          }
          cursor += 2;
        } else {
          while (cursor < frameData.length && frameData[cursor] !== 0) {
            cursor++;
          }
          cursor++;
        }
        if (cursor < frameData.length) {
          tags.artworkDataUrl = uint8ToDataUrl(frameData.slice(cursor), mime || 'image/jpeg');
        }
      }

      offset += 10 + frameSize;
    }
  } catch {
    // fallback gracefully to filename parsing
  }
  return tags;
}

function cleanNameFromFilename(filename: string): { title: string; artist: string } {
  const base = filename.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
  const dashSplit = base.split(' - ');
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim() || 'Unknown Artist',
      title: dashSplit.slice(1).join(' - ').trim() || base,
    };
  }
  return { title: base || 'Untitled Track', artist: 'Local Artist' };
}

function probeAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const cleanup = () => URL.revokeObjectURL(url);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}

function probeVideoMetadata(
  blob: Blob
): Promise<{ duration: number; resolution: string; thumbnailUrl?: string }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const finish = (thumb?: string) => {
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      const res = video.videoWidth && video.videoHeight ? `${video.videoWidth}×${video.videoHeight}` : 'HD';
      URL.revokeObjectURL(url);
      resolve({ duration: dur, resolution: res, thumbnailUrl: thumb });
    };

    video.onloadedmetadata = () => {
      const targetTime = Math.min(2, (video.duration || 4) * 0.15);
      video.currentTime = Number.isFinite(targetTime) ? targetTime : 0;
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 270;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          finish(canvas.toDataURL('image/jpeg', 0.8));
          return;
        }
      } catch {
        // ignore thumbnail errors
      }
      finish(undefined);
    };

    video.onerror = () => finish(undefined);
    video.src = url;
  });
}

export async function importAudioFile(file: File): Promise<Track> {
  const ext = getExtension(file.name).toUpperCase() || 'AUDIO';
  const tags = await parseId3v2Tags(file);
  const fallback = cleanNameFromFilename(file.name);
  const duration = await probeAudioDuration(file);
  const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
  const folder = relPath && relPath.includes('/')
    ? '/' + relPath.split('/').slice(0, -1).join('/')
    : '/Imported Music';

  const bitrate = duration > 0 ? Math.round((file.size * 8) / (duration * 1000)) : 320;

  return {
    id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: tags.title || fallback.title,
    artist: tags.artist || fallback.artist,
    album: tags.album || 'Local Library',
    genre: tags.genre || 'Imported',
    duration: duration || 180,
    format: ext,
    sampleRate: ext === 'FLAC' || ext === 'WAV' ? 48000 : 44100,
    bitrate,
    artworkUrl: tags.artworkDataUrl,
    folder,
    addedAt: Date.now(),
    playCount: 0,
    lastPosition: 0,
    isFavorite: false,
    sourceType: 'imported',
    fileName: file.name,
    fileSize: file.size,
    fileBlob: file,
  };
}

export async function importVideoFile(file: File): Promise<VideoItem> {
  const ext = getExtension(file.name).toUpperCase() || 'VIDEO';
  const meta = await probeVideoMetadata(file);
  const title = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim() || 'Local Video';

  return {
    id: `video-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    subtitle: `${ext} · Offline Local Video`,
    duration: meta.duration || 60,
    format: ext,
    resolution: meta.resolution,
    thumbnailUrl: meta.thumbnailUrl,
    addedAt: Date.now(),
    lastPosition: 0,
    sourceType: 'imported',
    fileName: file.name,
    fileSize: file.size,
    fileBlob: file,
  };
}
