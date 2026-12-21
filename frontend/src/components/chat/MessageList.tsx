import { useEffect, useRef } from 'react';
import { getChatTheme, type ConversationDTO, type MessageDTO } from '@messenger/shared';
import { useChatStore } from '../../store/chatStore';
import {
  formatDateDivider,
  getConversationTitle,
  getParticipantDisplayName,
} from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { MessageBubble } from './MessageBubble';

interface MessageListProps {
  conversation: ConversationDTO;
  currentUserId: string;
  messages: MessageDTO[];
  hasMore: boolean;
  isLoading: boolean;
  typingUserIds: string[];
}

export function MessageList({
  conversation,
  currentUserId,
  messages,
  hasMore,
  isLoading,
  typingUserIds,
}: MessageListProps) {
  const loadOlderMessages = useChatStore((s) => s.loadOlderMessages);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);
  const theme = getChatTheme(conversation.themeId);

  useEffect(() => {
    const isInitialOrNew = messages.length > prevCountRef.current;
    if (isInitialOrNew || typingUserIds.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: prevCountRef.current === 0 ? 'auto' : 'smooth' });
    }
    prevCountRef.current = messages.length;
  }, [messages.length, typingUserIds.length, conversation.id]);

  // Map each recipient to the latest message ID they have seen
  const latestSeenByUser = new Map<string, string>();
  for (const msg of messages) {
    for (const receipt of msg.receipts) {
      if (receipt.userId !== currentUserId && receipt.status === 'SEEN') {
        latestSeenByUser.set(receipt.userId, msg.id);
      }
    }
  }

  let lastOwnMessageId: string | null = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].senderId === currentUserId && messages[i].type !== 'SYSTEM') {
      lastOwnMessageId = messages[i].id;
      break;
    }
  }

  const typingParticipants = conversation.participants.filter((p) =>
    typingUserIds.includes(p.userId),
  );

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4">
      {hasMore && (
        <div className="mb-4 flex justify-center">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void loadOlderMessages(conversation.id)}
            className="rounded-full bg-slate-100 px-4 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200 disabled:opacity-60 dark:bg-[#3a3b3c] dark:text-slate-300"
          >
            {isLoading ? 'Loading...' : 'Load older messages'}
          </button>
        </div>
      )}

      {messages.length === 0 && !isLoading ? (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <Avatar name={getConversationTitle(conversation, currentUserId)} size="xl" />
          <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
            {getConversationTitle(conversation, currentUserId)}
          </h3>
          <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
            Say hi! Messages are delivered in real time over WebSockets.
          </p>
        </div>
      ) : (
        messages.map((msg, idx) => {
          const prev = messages[idx - 1];
          const next = messages[idx + 1];

          const showDateDivider =
            !prev || new Date(prev.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();

          const isSameAsPrev =
            prev &&
            prev.type !== 'SYSTEM' &&
            msg.type !== 'SYSTEM' &&
            prev.senderId === msg.senderId &&
            !showDateDivider &&
            new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60_000;

          const isSameAsNext =
            next &&
            next.type !== 'SYSTEM' &&
            msg.type !== 'SYSTEM' &&
            next.senderId === msg.senderId &&
            new Date(next.createdAt).toDateString() === new Date(msg.createdAt).toDateString() &&
            new Date(next.createdAt).getTime() - new Date(msg.createdAt).getTime() < 5 * 60_000;

          const seenByParticipants = conversation.participants.filter(
            (p) => p.userId !== currentUserId && latestSeenByUser.get(p.userId) === msg.id,
          );

          return (
            <div key={msg.id}>
              {showDateDivider && (
                <div className="my-4 flex justify-center">
                  <span className="text-[11px] font-medium text-slate-400">
                    {formatDateDivider(msg.createdAt)}
                  </span>
                </div>
              )}
              <MessageBubble
                message={msg}
                currentUserId={currentUserId}
                isGroup={conversation.type === 'GROUP'}
                isFirstInGroup={!isSameAsPrev}
                isLastInGroup={!isSameAsNext}
                theme={theme}
                seenByParticipants={seenByParticipants}
                isLastOwnMessage={msg.id === lastOwnMessageId}
                participants={conversation.participants}
              />
            </div>
          );
        })
      )}

      {/* Typing Indicator */}
      {typingParticipants.length > 0 && (
        <div className="mt-2.5 flex items-center gap-2">
          <Avatar
            name={getParticipantDisplayName(typingParticipants[0])}
            src={typingParticipants[0].user.avatarUrl}
            size="sm"
          />
          <div className="flex items-center gap-1 rounded-2xl bg-[#f0f2f5] px-3.5 py-2.5 dark:bg-[#303030]">
            <span className="typing-dot h-2 w-2 rounded-full bg-slate-500 dark:bg-slate-300" />
            <span className="typing-dot h-2 w-2 rounded-full bg-slate-500 dark:bg-slate-300" />
            <span className="typing-dot h-2 w-2 rounded-full bg-slate-500 dark:bg-slate-300" />
          </div>
          <span className="text-[11px] text-slate-400">
            {typingParticipants.map((p) => getParticipantDisplayName(p).split(' ')[0]).join(', ')}{' '}
            is typing...
          </span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
