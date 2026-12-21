import { useUiStore } from '../store/uiStore';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }
  return audioContext;
}

export function playNotificationSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;

    // Subtle Messenger-inspired dual-tone pop
    const playTone = (freq: number, start: number, duration: number, gainPeak: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };

    playTone(587.33, now, 0.12, 0.08); // D5
    playTone(880, now + 0.075, 0.16, 0.06); // A5
  } catch {
    // Ignore audio playback errors (e.g. autoplay restrictions)
  }
}

interface IncomingNotificationOptions {
  title: string;
  body: string;
  isActiveConversation: boolean;
  onClick?: () => void;
}

export function notifyIncomingMessage({
  title,
  body,
  isActiveConversation,
  onClick,
}: IncomingNotificationOptions): void {
  const { soundEnabled, desktopNotificationsEnabled } = useUiStore.getState();

  if (soundEnabled) {
    playNotificationSound();
  }

  if (
    desktopNotificationsEnabled &&
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted' &&
    (document.hidden || !isActiveConversation)
  ) {
    try {
      const notification = new Notification(title, {
        body,
        tag: `messenger-${title}`,
      });
      notification.onclick = () => {
        window.focus();
        onClick?.();
        notification.close();
      };
    } catch {
      // Ignore notification errors in restricted contexts
    }
  }
}
