import { useState } from 'react';
import { Check, Forward, Search, Users, X } from 'lucide-react';
import type { MessageDTO } from '@messenger/shared';
import { messageApi } from '../../api/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { getConversationTitle, getOtherParticipant } from '../../utils/format';
import { Avatar } from '../common/Avatar';

interface ForwardMessageModalProps {
  message: MessageDTO;
  onClose: () => void;
}

function getMessagePreview(message: MessageDTO): string {
  if (message.content) return message.content;
  if (message.type === 'AUDIO') return 'Voice message';
  if (message.type === 'IMAGE') return 'Photo';
  if (message.type === 'FILE') return message.attachments[0]?.fileName ?? 'File attachment';
  return 'Message';
}

export function ForwardMessageModal({ message, onClose }: ForwardMessageModalProps) {
  const user = useAuthStore((s) => s.user);
  const { conversations, archivedConversations } = useChatStore();
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);

  if (!user) return null;

  const allConversations = [...conversations, ...archivedConversations];
  const trimmed = query.trim().toLowerCase();
  const filtered = trimmed
    ? allConversations.filter((c) => getConversationTitle(c, user.id).toLowerCase().includes(trimmed))
    : allConversations;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleForward = async () => {
    if (selectedIds.length === 0) return;
    setIsSending(true);
    try {
      await messageApi.forward(message.id, selectedIds);
      showToast(
        selectedIds.length === 1
          ? 'Message forwarded.'
          : `Message forwarded to ${selectedIds.length} chats.`,
      );
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to forward message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        className="modal-enter w-full max-w-md rounded-2xl border border-black/8 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c1f]"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Forward className="h-5 w-5 text-[#0084FF]" />
            Forward Message
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Preview */}
        <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-[#3e4042] dark:bg-[#1f2023]">
          <p className="font-semibold text-slate-500 dark:text-slate-400">Preview</p>
          <p className="mt-0.5 truncate text-sm text-slate-800 dark:text-slate-100">
            {getMessagePreview(message)}
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full rounded-full bg-slate-100 py-2 pr-4 pl-10 text-sm text-slate-900 outline-none dark:bg-[#3a3b3c] dark:text-white"
          />
        </div>

        {/* Conversation list */}
        <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No conversations found.</p>
          ) : (
            filtered.map((conv) => {
              const title = getConversationTitle(conv, user.id);
              const other = getOtherParticipant(conv, user.id);
              const isSelected = selectedIds.includes(conv.id);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => toggleSelect(conv.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-[#3a3b3c]"
                >
                  {conv.type === 'GROUP' && !conv.avatarUrl ? (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-white">
                      <Users className="h-4 w-4" />
                    </div>
                  ) : (
                    <Avatar
                      name={title}
                      src={conv.type === 'GROUP' ? conv.avatarUrl : other?.user.avatarUrl}
                      size="md"
                      isOnline={conv.type === 'DIRECT' && (other?.user.isOnline ?? false)}
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-white">
                    {title}
                  </span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[#0084FF] bg-[#0084FF] text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          disabled={isSending || selectedIds.length === 0}
          onClick={() => void handleForward()}
          className="mt-4 w-full rounded-xl bg-[#0084FF] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
        >
          {isSending
            ? 'Forwarding...'
            : selectedIds.length > 0
              ? `Forward (${selectedIds.length})`
              : 'Select chats to forward'}
        </button>
      </div>
    </div>
  );
}
