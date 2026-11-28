import React, { useEffect, useRef, useState } from 'react';
import {
  FastForward,
  Film,
  FolderPlus,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { getBundledAudioUrl } from '../audio/offlineMediaFactory';
import { useXedo } from '../context/XedoContext';
import { VideoItem } from '../types/media';
import { formatDuration } from '../utils/formatters';
import { ArtCover } from './BrandMark';

type AspectMode = 'contain' | 'cover' | '16:9' | '4:3';

/**
 * Generates a real playable offline WebM video blob from our studio image + lossless WAV audio
 * using MediaRecorder when supported, so bundled videos play natively inside <video> with PiP & Fullscreen.
 */
async function createBundledVideoBlob(video: VideoItem): Promise<Blob | null> {
  try {
    if (typeof MediaRecorder === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((res) => {
      img.onload = () => res();
      img.onerror = () => res();
      if (video.thumbnailUrl) img.src = video.thumbnailUrl;
      else res();
    });

    const stream = canvas.captureStream(15);
    const audioUrl = getBundledAudioUrl(
      video.bundledVideoId === 'studio_session_2' ? 'analog_1' : 'nocturne_1'
    );
    const audioEl = new Audio(audioUrl);
    audioEl.crossOrigin = 'anonymous';
    const actx = new AudioContext();
    const src = actx.createMediaElementSource(audioEl);
    const dest = actx.createMediaStreamDestination();
    src.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    });

    recorder.start(250);
    await audioEl.play().catch(() => undefined);

    const start = performance.now();
    const renderDurationMs = 5000;
    const drawFrame = () => {
      const elapsed = performance.now() - start;
      ctx.fillStyle = '#09090D';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (img.naturalWidth > 0) {
        const zoom = 1 + (elapsed / renderDurationMs) * 0.04;
        const dw = canvas.width * zoom;
        const dh = canvas.height * zoom;
        ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      }
      // Subtle acoustic bar overlay
      ctx.fillStyle = 'rgba(162, 118, 255, 0.72)';
      for (let i = 0; i < 24; i++) {
        const bh = 8 + Math.abs(Math.sin(elapsed * 0.004 + i * 0.5)) * 28;
        ctx.fillRect(28 + i * 10, canvas.height - 24 - bh, 5, bh);
      }

      if (elapsed < renderDurationMs) {
        requestAnimationFrame(drawFrame);
      } else {
        audioEl.pause();
        recorder.stop();
        actx.close().catch(() => undefined);
      }
    };
    requestAnimationFrame(drawFrame);
    return await done;
  } catch {
    return null;
  }
}

export const VideoPlayerModal: React.FC = () => {
  const {
    videos,
    activeVideoId,
    closeVideoPlayer,
    saveVideoProgress,
    notify,
  } = useXedo();

  const video = videos.find((v) => v.id === activeVideoId) ?? null;
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [videoSrc, setVideoSrc] = useState<string>('');
  const [loadingStream, setLoadingStream] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [aspect, setAspect] = useState<AspectMode>('contain');
  const [brightness, setBrightness] = useState(100);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gestureHint, setGestureHint] = useState<string | null>(null);

  const touchStartY = useRef<number | null>(null);
  const touchSide = useRef<'left' | 'right'>('right');
  const touchStartVal = useRef<number>(1);

  useEffect(() => {
    if (!video) return;
    let active = true;
    let objectUrl = '';

    (async () => {
      if (video.sourceType === 'imported' && video.fileBlob) {
        objectUrl = URL.createObjectURL(video.fileBlob);
        if (active) setVideoSrc(objectUrl);
      } else {
        setLoadingStream(true);
        const blob = await createBundledVideoBlob(video);
        if (active) {
          if (blob && blob.size > 0) {
            objectUrl = URL.createObjectURL(blob);
            setVideoSrc(objectUrl);
          } else {
            // Fallback to audio-only bundled stream if MediaRecorder unsupported
            setVideoSrc('');
          }
          setLoadingStream(false);
        }
      }
    })();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setVideoSrc('');
      setPlaying(false);
    };
  }, [video?.id]);

  if (!video) return null;

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  };

  const seekBy = (delta: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || duration, el.currentTime + delta));
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => undefined);
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => undefined);
      setIsFullscreen(false);
    }
  };

  const togglePiP = async () => {
    const el = videoRef.current;
    if (!el || !document.pictureInPictureEnabled) {
      notify('Picture-in-Picture is not supported in this browser.');
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      notify('Start video playback first to enter Picture-in-Picture.');
    }
  };

  const cycleAspect = () => {
    const modes: AspectMode[] = ['contain', 'cover', '16:9', '4:3'];
    setAspect(modes[(modes.indexOf(aspect) + 1) % modes.length]);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartY.current = touch.clientY;
    const isLeft = touch.clientX < window.innerWidth / 2;
    touchSide.current = isLeft ? 'left' : 'right';
    touchStartVal.current = isLeft ? brightness : volume;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const deltaY = touchStartY.current - touch.clientY;

    if (touchSide.current === 'left') {
      const next = Math.max(30, Math.min(150, Math.round(touchStartVal.current + deltaY * 0.35)));
      setBrightness(next);
      setGestureHint(`Brightness ${next}%`);
    } else {
      const next = Math.max(0, Math.min(1, touchStartVal.current + deltaY / 220));
      setVolume(next);
      if (videoRef.current) videoRef.current.volume = next;
      setGestureHint(`Volume ${Math.round(next * 100)}%`);
    }
  };

  const handleTouchEnd = () => {
    touchStartY.current = null;
    window.setTimeout(() => setGestureHint(null), 900);
  };

  const aspectClass =
    aspect === 'cover'
      ? 'w-full h-full object-cover'
      : aspect === '16:9'
      ? 'aspect-video max-h-full w-full object-fill'
      : aspect === '4:3'
      ? 'aspect-[4/3] max-h-full object-fill'
      : 'w-full h-full object-contain';

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[70] flex flex-col bg-[#09090D] text-white select-none"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-gradient-to-b from-black/80 to-transparent z-10">
        <div className="min-w-0 pr-4">
          <p className="text-sm sm:text-base font-semibold truncate">{video.title}</p>
          <p className="text-xs text-[#A1A1AA] truncate">
            {video.format} · {video.resolution} · Aspect: {aspect.toUpperCase()}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={cycleAspect}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium min-h-[40px]"
          >
            {aspect === 'contain' ? 'Fit' : aspect === 'cover' ? 'Fill' : aspect}
          </button>
          <button
            type="button"
            aria-label="Picture in Picture"
            onClick={togglePiP}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
          >
            <PictureInPicture2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Toggle Fullscreen"
            onClick={toggleFullscreen}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
          <button
            type="button"
            aria-label="Close Video Player"
            onClick={() => {
              if (videoRef.current) saveVideoProgress(video.id, videoRef.current.currentTime);
              closeVideoPlayer();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Video Surface with Touch Brightness / Volume Gestures */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden bg-black"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={togglePlay}
      >
        {loadingStream ? (
          <div className="text-center space-y-2">
            <Film className="w-10 h-10 text-[var(--xedo-accent-fg)] mx-auto animate-pulse" />
            <p className="text-sm text-[#A1A1AA]">Preparing offline studio video stream…</p>
          </div>
        ) : videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            playsInline
            style={{ filter: `brightness(${brightness}%)` }}
            className={aspectClass}
            onLoadedMetadata={(e) => {
              const el = e.currentTarget;
              setDuration(el.duration || video.duration);
              if (video.lastPosition > 0 && video.lastPosition < (el.duration || 999)) {
                el.currentTime = video.lastPosition;
              }
              el.playbackRate = speed;
              el.volume = volume;
              el.play().catch(() => undefined);
            }}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setCurrentTime(t);
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => {
              setPlaying(false);
              if (videoRef.current) saveVideoProgress(video.id, videoRef.current.currentTime);
            }}
          />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            <ArtCover src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-contain" />
            <div className="absolute bottom-6 left-6 bg-black/75 px-4 py-2 rounded-xl text-xs text-[#A1A1AA]">
              Import an MP4, MOV, MKV, or WEBM file to play local video streams directly.
            </div>
          </div>
        )}

        {gestureHint && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 rounded-xl bg-black/80 border border-white/15 px-4 py-2 text-xs font-mono text-white">
            {gestureHint}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="px-4 sm:px-6 py-4 bg-gradient-to-t from-black/90 via-black/70 to-transparent space-y-3 z-10">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums text-[#A1A1AA] w-12">
            {formatDuration(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Video seek bar"
            min={0}
            max={duration || video.duration || 1}
            step={0.1}
            value={currentTime}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              setCurrentTime(val);
              if (videoRef.current) videoRef.current.currentTime = val;
            }}
            className="flex-1 xedo-slider"
            style={{
              background: `linear-gradient(to right, var(--xedo-accent-fg) ${
                ((currentTime / (duration || video.duration || 1)) * 100) || 0
              }%, rgba(255,255,255,0.22) 0%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
          <span className="text-xs font-mono tabular-nums text-[#A1A1AA] w-12 text-right">
            {formatDuration(duration || video.duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Rewind 10 seconds"
              onClick={() => seekBy(-10)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label={playing ? 'Pause' : 'Play'}
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] text-white flex items-center justify-center"
            >
              {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              type="button"
              aria-label="Forward 10 seconds"
              onClick={() => seekBy(10)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10"
            >
              <FastForward className="w-5 h-5" />
            </button>
          </div>

          {/* Brightness, Volume & Speed Sliders */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 text-[#A1A1AA]">
              <Sun className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
              <input
                type="range"
                aria-label="Video brightness"
                min={30}
                max={150}
                value={brightness}
                onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                className="w-20 xedo-slider"
                style={{ background: 'rgba(255,255,255,0.2)', height: '4px', borderRadius: '9999px' }}
              />
            </label>

            <label className="flex items-center gap-2 text-[#A1A1AA]">
              <Volume2 className="w-4 h-4 text-[var(--xedo-accent-fg)]" />
              <input
                type="range"
                aria-label="Video volume"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setVolume(v);
                  if (videoRef.current) videoRef.current.volume = v;
                }}
                className="w-20 xedo-slider"
                style={{ background: 'rgba(255,255,255,0.2)', height: '4px', borderRadius: '9999px' }}
              />
            </label>

            <div className="flex items-center gap-1">
              {[0.5, 1, 1.25, 1.5, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSpeed(s);
                    if (videoRef.current) videoRef.current.playbackRate = s;
                  }}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] ${
                    speed === s ? 'bg-[var(--xedo-accent)] text-white' : 'bg-white/10 text-[#A1A1AA]'
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const VideoLibraryView: React.FC = () => {
  const { videos, openVideoPlayer, importFiles, removeVideo } = useXedo();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#0F0F16] dark:text-white">
            Video Library
          </h1>
          <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] mt-1">
            {videos.length} offline video{videos.length === 1 ? '' : 's'} · MP4, MKV, MOV, AVI, WEBM
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="video/*,.mp4,.mkv,.mov,.avi,.webm,.m4v"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) importFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--xedo-accent)] hover:bg-[var(--xedo-accent-hover)] px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Import Videos</span>
          </button>
        </div>
      </div>

      {videos.length === 0 ? (
        <div className="rounded-3xl bg-[#F1F1F5] dark:bg-[#111118] border border-black/8 dark:border-white/8 p-8 text-center">
          <Film className="w-10 h-10 text-[var(--xedo-accent-fg)] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-[#0F0F16] dark:text-white">No offline videos yet</h2>
          <p className="mt-1 text-sm text-[#52525E] dark:text-[#A1A1AA]">
            Import MP4, MOV, MKV, or WEBM files to watch offline with gesture brightness/volume & PiP.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map((vid) => {
            const resumePct = vid.duration > 0 ? Math.min(100, (vid.lastPosition / vid.duration) * 100) : 0;
            return (
              <div
                key={vid.id}
                className="group rounded-2xl bg-white dark:bg-[#191922] border border-black/8 dark:border-white/8 overflow-hidden hover:border-[var(--xedo-accent-border)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => openVideoPlayer(vid.id)}
                  className="w-full text-left"
                >
                  <div className="relative aspect-video bg-[#111118] overflow-hidden">
                    <ArtCover
                      src={vid.thumbnailUrl}
                      alt={vid.title}
                      className="w-full h-full rounded-none group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 right-2.5 rounded bg-black/80 px-2 py-0.5 text-[11px] font-mono tabular-nums text-white">
                      {formatDuration(vid.duration)}
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="w-12 h-12 rounded-full bg-[var(--xedo-accent)] text-white flex items-center justify-center shadow-lg opacity-90 group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </span>
                    {resumePct > 2 && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                        <div className="h-full bg-[var(--xedo-accent)]" style={{ width: `${resumePct}%` }} />
                      </div>
                    )}
                  </div>
                </button>

                <div className="p-3.5 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openVideoPlayer(vid.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-sm font-semibold text-[#0F0F16] dark:text-white truncate">
                      {vid.title}
                    </p>
                    <p className="text-xs text-[#52525E] dark:text-[#A1A1AA] truncate mt-0.5">
                      {vid.subtitle} · {vid.resolution}
                    </p>
                  </button>
                  {vid.sourceType === 'imported' && (
                    <button
                      type="button"
                      aria-label={`Delete ${vid.title}`}
                      onClick={() => removeVideo(vid.id)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
