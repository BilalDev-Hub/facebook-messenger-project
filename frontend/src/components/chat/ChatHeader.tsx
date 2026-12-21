import { ChevronLeft, Info, Search, Users } from 'lucide-react';
import { getChatTheme, type ConversationDTO } from '@messenger/shared';
import { useUiStore } from '../../store/uiStore';
import {
  formatLastSeen,
  getConversationTitle,
  getOtherParticipant,
} from '../../utils/format';
import { Avatar } from '../common/Avatar';

interface ChatHeaderProps {
  conversation: ConversationDTO;
  currentUserId: string;
}

export function ChatHeader({ conversation, currentUserId }: ChatHeaderProps) {
  const {
    showInfoDrawer,
    toggleInfoDrawer,
    showSearchInChat,
    toggleSearchInChat,
    setMobileView,
  } = useUiStore();

  const theme = getChatTheme(conversation.themeId);
  const title = getConversationTitle(conversation, currentUserId);
  const other = getOtherParticipant(conversation, currentUserId);

  const subtitle =
    conversation.type === 'GROUP'
      ? `${conversation.participants.length} members`
      : other
        ? formatLastSeen(other.user.lastSeenAt, other.user.isOnline)
        : '';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 shadow-xs dark:border-[#3e4042] dark:bg-[#242526]">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileView('sidebar')}
          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-[#3a3b3c]"
          aria-label="Back to chats"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {conversation.type === 'GROUP' ? (
          conversation.avatarUrl ? (
            <Avatar name={title} src={conversation.avatarUrl} size="md" />
          ) : (
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
              style={{ background: theme.bubbleGradient }}
            >
              <Users className="h-5 w-5" />
            </div>
          )
        ) : (
          <Avatar
            name={title}
            src={other?.user.avatarUrl}
            size="md"
            isOnline={other?.user.isOnline ?? false}
          />
        )}

        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={toggleSearchInChat}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
            showSearchInChat
              ? 'bg-slate-100 dark:bg-[#3a3b3c]'
              : 'hover:bg-slate-100 dark:hover:bg-[#3a3b3c]'
          }`}
          style={{ color: theme.accent }}
          title="Search in conversation"
        >
          <Search className="h-[19px] w-[19px]" />
        </button>
        <button
          type="button"
          onClick={toggleInfoDrawer}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
            showInfoDrawer
              ? 'bg-slate-100 dark:bg-[#3a3b3c]'
              : 'hover:bg-slate-100 dark:hover:bg-[#3a3b3c]'
          }`}
          style={{ color: theme.accent }}
          title="Conversation information"
        >
          <Info className="h-[20px] w-[20px]" />
        </button>
      </div>
    </header>
  );
}
