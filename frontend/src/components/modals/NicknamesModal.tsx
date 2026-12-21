import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { ConversationDTO } from '@messenger/shared';
import { conversationApi } from '../../api/endpoints';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { Avatar } from '../common/Avatar';

interface NicknamesModalProps {
  conversation: ConversationDTO;
  onClose: () => void;
}

export function NicknamesModal({ conversation, onClose }: NicknamesModalProps) {
  const upsertConversation = useChatStore((s) => s.upsertConversation);
  const showToast = useUiStore((s) => s.showToast);

  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of conversation.participants) {
      initial[p.userId] = p.nickname ?? '';
    }
    return initial;
  });

  const handleSave = async (targetUserId: string) => {
    try {
      const val = drafts[targetUserId]?.trim() || null;
      const res = await conversationApi.setNickname(conversation.id, targetUserId, val);
      upsertConversation(res.conversation);
      showToast('Nickname updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update nickname.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#242526]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Nicknames</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          {conversation.participants.map((p) => (
            <div key={p.userId} className="flex items-center gap-3">
              <Avatar name={p.user.displayName} src={p.user.avatarUrl} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                  {p.user.displayName}
                </p>
                <input
                  type="text"
                  maxLength={40}
                  value={drafts[p.userId] ?? ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [p.userId]: e.target.value }))}
                  placeholder="Set nickname"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleSave(p.userId)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700"
                title="Save nickname"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
