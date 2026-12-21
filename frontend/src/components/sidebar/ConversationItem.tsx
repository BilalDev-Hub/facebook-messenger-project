import { BellOff, Pin, Users } from 'lucide-react';
import type { ConversationDTO } from '@messenger/shared';
import {
  formatRelativeTime,
  getConversationTitle,
  getMyParticipant,
  getOtherParticipant,
} from '../../utils/format';
import { Avatar } from '../common/Avatar';

interface ConversationItemProps {
  conversation: ConversationDTO;
  currentUserId: string;
  isActive: boolean;
  isTyping: boolean;
  onSelect: () => void;
}

function getPreviewText(conversation: ConversationDTO, currentUserId: string): string {
  const msg = conversation.lastMessage;
  if (!msg) return 'Start a conversation';
  if (msg.deletedForAll) return 'Message unsent';
  if (msg.type === 'SYSTEM') return msg.content ?? 'System update';

  const prefix = msg.senderId === currentUserId ? 'You: ' : '';
  if (msg.content) return `${prefix}${msg.content}`;
  if (msg.type === 'AUDIO') return `${prefix}Sent a voice message`;
  if (msg.type === 'IMAGE') return `${prefix}Sent a photo`;
  if (msg.type === 'FILE') return `${prefix}Sent a file`;
  return 'New message';
}

export function ConversationItem({
  conversation,
  currentUserId,
  isActive,
  isTyping,
  onSelect,
}: ConversationItemProps) {
  const title = getConversationTitle(conversation, currentUserId);
  const myParticipant = getMyParticipant(conversation, currentUserId);
  const other = getOtherParticipant(conversation, currentUserId);
  const isUnread = conversation.unreadCount > 0 && !isActive;
  const preview = isTyping ? 'Typing...' : getPreviewText(conversation, currentUserId);
  const timestamp = formatRelativeTime(conversation.lastMessage?.createdAt ?? conversation.lastMessageAt);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition ${
        isActive
          ? 'bg-[#0084FF]/[0.09] dark:bg-[#0084FF]/[0.16]'
          : 'hover:bg-[#f2f4f7] dark:hover:bg-[#25272c]'
      }`}
    >
      {isActive && (
        <span
          className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full bg-[#0084FF]"
          aria-hidden="true"
        />
      )}
      {conversation.type === 'GROUP' ? (
        conversation.avatarUrl ? (
          <Avatar name={title} src={conversation.avatarUrl} size="lg" />
        ) : (
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-white">
            <Users className="h-5 w-5" />
          </div>
        )
      ) : (
        <Avatar
          name={title}
          src={other?.user.avatarUrl}
          size="lg"
          isOnline={other?.user.isOnline ?? false}
        />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`truncate text-[15px] ${
              isUnread
                ? 'font-bold text-slate-900 dark:text-white'
                : 'font-medium text-slate-900 dark:text-slate-100'
            }`}
          >
            {title}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {myParticipant?.isPinned && <Pin className="h-3 w-3 text-slate-400" />}
            {myParticipant?.isMuted && <BellOff className="h-3 w-3 text-slate-400" />}
          </div>
        </div>

        <div className="mt-0.5 flex items-center gap-1.5 text-[13px]">
          <span
            className={`truncate ${
              isTyping
                ? 'font-medium text-blue-600 dark:text-blue-400'
                : isUnread
                  ? 'font-semibold text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {preview}
          </span>
          {timestamp && (
            <>
              <span className="shrink-0 text-slate-400">·</span>
              <span className="shrink-0 text-xs text-slate-400">{timestamp}</span>
            </>
          )}
        </div>
      </div>

      {isUnread && (
        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#0084FF] px-1.5 text-[11px] font-bold text-white">
          {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
        </span>
      )}
    </button>
  );
}
