import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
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

const NEAR_BOTTOM_THRESHOLD = 140;

export function MessageList({
  conversation,
  currentUserId,
  messages,
  hasMore,
  isLoading,
  typingUserIds,
}: MessageListProps) {
  const loadOlderMessages = useChatStore((s) => s.loadOlderMessages);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevConvIdRef = useRef<string | null>(null);
  const prevCountRef = useRef(0);
  const isNearBottomRef = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const theme = getChatTheme(conversation.themeId);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior });
    setShowScrollButton(false);
    isNearBottomRef.current = true;
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance <= NEAR_BOTTOM_THRESHOLD;
    isNearBottomRef.current = nearBottom;
    setShowScrollButton(!nearBottom);
  };

  useEffect(() => {
    const isNewConv = prevConvIdRef.current !== conversation.id;
    const addedMessages = messages.length > prevCountRef.current;
    const lastMessage = messages[messages.length - 1];
    const sentByMe = lastMessage?.senderId === currentUserId;

    if (isNewConv) {
      prevConvIdRef.current = conversation.id;
      isNearBottomRef.current = true;
      setShowScrollButton(false);
      bottomRef.current?.scrollIntoView({ behavior: 'auto' });
    } else if (addedMessages && (isNearBottomRef.current || sentByMe)) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (typingUserIds.length > 0 && isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }

    prevCountRef.current = messages.length;
  }, [conversation.id, messages, typingUserIds.length, currentUserId]);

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
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-4"
      >
        {hasMore && (
          <div className="mb-4 flex justify-center">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadOlderMessages(conversation.id)}
              className="rounded-full border border-black/8 bg-white px-4 py-1.5 text-xs font-medium text-[#525866] shadow-xs transition hover:bg-[#f2f4f7] disabled:opacity-60 dark:border-white/10 dark:bg-[#222428] dark:text-[#a1a7b3]"
            >
              {isLoading ? 'Loading...' : 'Load older messages'}
            </button>
          </div>
        )}

        {messages.length === 0 && !isLoading ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Avatar name={getConversationTitle(conversation, currentUserId)} size="xl" />
            <h3 className="mt-3 text-lg font-bold text-[#111318] dark:text-white">
              {getConversationTitle(conversation, currentUserId)}
            </h3>
            <p className="mt-1 max-w-xs text-sm text-[#525866] dark:text-[#a1a7b3]">
              Say hi! Messages sync in real time across devices and networks.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const prev = messages[idx - 1];
            const next = messages[idx + 1];

            const showDateDivider =
              !prev ||
              new Date(prev.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();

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
                    <span className="text-[11px] font-medium text-[#767d8a]">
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
            <div className="flex items-center gap-1 rounded-2xl border border-black/6 bg-white px-3.5 py-2.5 dark:border-white/6 dark:bg-[#222428]">
              <span className="typing-dot h-2 w-2 rounded-full bg-[#767d8a] dark:bg-[#a1a7b3]" />
              <span className="typing-dot h-2 w-2 rounded-full bg-[#767d8a] dark:bg-[#a1a7b3]" />
              <span className="typing-dot h-2 w-2 rounded-full bg-[#767d8a] dark:bg-[#a1a7b3]" />
            </div>
            <span className="text-[11px] text-[#767d8a]">
              {typingParticipants.map((p) => getParticipantDisplayName(p).split(' ')[0]).join(', ')}{' '}
              is typing...
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Scroll to bottom floating button */}
      {showScrollButton && (
        <button
          type="button"
          onClick={() => scrollToBottom('smooth')}
          className="absolute right-4 bottom-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-[#525866] shadow-md transition hover:scale-105 hover:text-[#111318] dark:border-white/12 dark:bg-[#25272c] dark:text-[#eceef2]"
          aria-label="Scroll to latest messages"
          title="Scroll to latest messages"
        >
          <ChevronDown className="h-5 w-5" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}
