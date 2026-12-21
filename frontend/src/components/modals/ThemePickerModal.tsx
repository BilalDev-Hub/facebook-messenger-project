import { Check, X } from 'lucide-react';
import { CHAT_THEME_LIST, type ChatThemeId, type ConversationDTO } from '@messenger/shared';
import { conversationApi } from '../../api/endpoints';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';

interface ThemePickerModalProps {
  conversation: ConversationDTO;
  onClose: () => void;
}

export function ThemePickerModal({ conversation, onClose }: ThemePickerModalProps) {
  const upsertConversation = useChatStore((s) => s.upsertConversation);
  const showToast = useUiStore((s) => s.showToast);

  const handleSelect = async (themeId: ChatThemeId) => {
    try {
      const res = await conversationApi.update(conversation.id, { themeId });
      upsertConversation(res.conversation);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to change theme.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#242526]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Choose Theme</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {CHAT_THEME_LIST.map((theme) => {
            const isSelected = conversation.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => void handleSelect(theme.id)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-500/10'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-[#3e4042] dark:hover:bg-[#3a3b3c]'
                }`}
              >
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-full text-white shadow-sm"
                  style={{ background: theme.swatch }}
                >
                  {isSelected && <Check className="h-5 w-5" />}
                </span>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  {theme.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
