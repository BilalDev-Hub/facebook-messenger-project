import { useState, type FormEvent } from 'react';
import { AtSign, Check, Copy, Globe, Share2, Wifi, WifiOff, X } from 'lucide-react';
import { userApi } from '../../api/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';

interface ShareConnectModalProps {
  onClose: () => void;
}

export function ShareConnectModal({ onClose }: ShareConnectModalProps) {
  const user = useAuthStore((s) => s.user);
  const { startDirectChat, connectionStatus } = useChatStore();
  const { setActiveTab, setMobileView, showToast } = useUiStore();

  const [copied, setCopied] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteLink = `${origin}/?chat=${encodeURIComponent(user.username)}`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      showToast('Invite link copied.');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast('Copy failed. Select the link manually.');
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: `Chat with ${user.displayName} on Messenger`,
        text: `Open this link to start a direct chat with @${user.username}`,
        url: inviteLink,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleConnectByUsername = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = usernameInput.trim().replace(/^@/, '');
    if (!cleaned) return;

    setIsConnecting(true);
    setError(null);
    try {
      const { user: target } = await userApi.findByUsername(cleaned);
      await startDirectChat(target.id);
      setActiveTab('inbox');
      setMobileView('chat');
      showToast(`Connected with ${target.displayName}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find user.');
    } finally {
      setIsConnecting(false);
    }
  };

  const statusMeta = {
    connected: {
      label: 'Connected',
      dot: 'bg-emerald-500',
      icon: Wifi,
      text: 'text-emerald-700 dark:text-emerald-400',
    },
    connecting: {
      label: 'Connecting...',
      dot: 'bg-amber-500',
      icon: Wifi,
      text: 'text-amber-700 dark:text-amber-400',
    },
    reconnecting: {
      label: 'Reconnecting...',
      dot: 'bg-amber-500 animate-pulse',
      icon: WifiOff,
      text: 'text-amber-700 dark:text-amber-400',
    },
    offline: {
      label: 'Offline',
      dot: 'bg-rose-500',
      icon: WifiOff,
      text: 'text-rose-700 dark:text-rose-400',
    },
  }[connectionStatus];

  const StatusIcon = statusMeta.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        className="modal-enter w-full max-w-md rounded-2xl border border-black/8 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c1f]"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111318] dark:text-white">Share & connect</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f2f4f7] text-[#525866] hover:bg-[#e5e7eb] dark:bg-[#25272c] dark:text-[#a1a7b3]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Invite link */}
        <div className="rounded-xl border border-black/8 bg-[#f6f7f9] p-3.5 dark:border-white/8 dark:bg-[#141518]">
          <p className="text-xs font-semibold text-[#111318] dark:text-white">
            Your direct chat link
          </p>
          <p className="mt-0.5 text-xs text-[#525866] dark:text-[#a1a7b3]">
            Anyone who opens this link from another device or network can message @{user.username}.
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={inviteLink}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs text-[#111318] outline-none dark:border-white/10 dark:bg-[#1b1c1f] dark:text-[#eceef2]"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0084FF] px-3 text-xs font-semibold text-white transition hover:bg-[#0073e6]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          {canNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-black/10 bg-white py-2 text-xs font-semibold text-[#111318] transition hover:bg-[#f2f4f7] dark:border-white/10 dark:bg-[#1b1c1f] dark:text-white"
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Share via device
            </button>
          )}
        </div>

        {/* Connect by username */}
        <form onSubmit={(e) => void handleConnectByUsername(e)} className="mt-4 space-y-2.5">
          <label className="block text-xs font-semibold text-[#111318] dark:text-white">
            Start a chat by username
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <AtSign className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#767d8a]" />
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="sara_ahmed"
                className="w-full rounded-xl border border-black/10 bg-[#f8f9fb] py-2 pr-3 pl-9 text-sm text-[#111318] outline-none transition focus:border-[#0084FF] focus:bg-white dark:border-white/10 dark:bg-[#141518] dark:text-white dark:focus:border-[#0084FF] dark:focus:bg-[#181a1f]"
              />
            </div>
            <button
              type="submit"
              disabled={isConnecting || !usernameInput.trim()}
              className="shrink-0 rounded-xl bg-[#0084FF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0073e6] disabled:opacity-50"
            >
              {isConnecting ? 'Opening...' : 'Chat'}
            </button>
          </div>
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </form>

        {/* Live network status */}
        <div className="mt-4 flex items-center justify-between border-t border-black/8 pt-3 text-xs dark:border-white/8">
          <div className={`inline-flex items-center gap-1.5 font-medium ${statusMeta.text}`}>
            <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
            <StatusIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {statusMeta.label}
          </div>
          <span className="inline-flex max-w-[55%] items-center gap-1 truncate text-[#767d8a] dark:text-[#8c93a0]">
            <Globe className="h-3 w-3 shrink-0" />
            <span className="truncate">{origin.replace(/^https?:\/\//, '')}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
