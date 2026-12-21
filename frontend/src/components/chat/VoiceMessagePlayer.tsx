import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

interface VoiceMessagePlayerProps {
  src: string;
  isOwn: boolean;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const WAVE_BARS = [35, 65, 45, 90, 55, 80, 40, 95, 70, 50, 85, 60, 40, 75, 55, 90, 45, 70, 35, 60];

export function VoiceMessagePlayer({ src, isOwn }: VoiceMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTime = () => setCurrentTime(audio.currentTime);
    const handleMeta = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);

    audio.addEventListener('timeupdate', handleTime);
    audio.addEventListener('loadedmetadata', handleMeta);
    audio.addEventListener('durationchange', handleMeta);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    return () => {
      audio.removeEventListener('timeupdate', handleTime);
      audio.removeEventListener('loadedmetadata', handleMeta);
      audio.removeEventListener('durationchange', handleMeta);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
    };
  }, [src]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      void audio.play().catch(() => setIsPlaying(false));
    }
  };

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  const handleSeek = (index: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = ((index + 0.5) / WAVE_BARS.length) * audio.duration;
  };

  return (
    <div className="flex min-w-[215px] max-w-[260px] items-center gap-2.5 py-0.5">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition hover:scale-105 ${
          isOwn
            ? 'bg-white/25 text-white hover:bg-white/35'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
        aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
      >
        {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-0.5 fill-current" />}
      </button>

      <div className="flex flex-1 items-center gap-[3px]" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        {WAVE_BARS.map((height, idx) => {
          const active = idx / WAVE_BARS.length <= progress && (isPlaying || currentTime > 0);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSeek(idx)}
              className={`w-[3px] rounded-full transition-colors ${
                isOwn
                  ? active
                    ? 'bg-white'
                    : 'bg-white/40'
                  : active
                    ? 'bg-blue-600 dark:bg-blue-400'
                    : 'bg-slate-400/50 dark:bg-slate-500'
              }`}
              style={{ height: `${Math.max(6, Math.round((height / 100) * 24))}px` }}
              aria-label={`Seek to ${Math.round((idx / WAVE_BARS.length) * 100)}%`}
            />
          );
        })}
      </div>

      <span
        className={`shrink-0 text-[11px] font-medium tabular-nums ${
          isOwn ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'
        }`}
      >
        {formatDuration(isPlaying || currentTime > 0 ? currentTime : duration)}
      </span>
    </div>
  );
}
