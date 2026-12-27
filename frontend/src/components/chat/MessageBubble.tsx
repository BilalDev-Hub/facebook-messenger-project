import { useState } from 'react';
import {
  Check,
  CheckCheck,
  Download,
  FileText,
  Forward,
  Pencil,
  Reply,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import {
  QUICK_REACTION_EMOJIS,
  type ChatTheme,
  type MessageDTO,
  type ParticipantDTO,
} from '@messenger/shared';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { formatFileSize, formatMessageTime, getParticipantDisplayName } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';

interface MessageBubbleProps {
  message: MessageDTO;
  currentUserId: string;
  isGroup: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  theme: ChatTheme;
  seenByParticipants: ParticipantDTO[];
  isLastOwnMessage: boolean;
  participants: ParticipantDTO[];
}

export function MessageBubble({
  message,
  currentUserId,
  isGroup,
  isFirstInGroup,
  isLastInGroup,
  theme,
  seenByParticipants,
  isLastOwnMessage,
  participants,
}: MessageBubbleProps) {
  const [showReactions, setShowReactions] = useState(false);
  const [showDeleteMenu, setShowDeleteMenu] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const { setReplyToMessage, setEditingMessage, deleteMessage, reactToMessage } = useChatStore();
  const { setLightboxUrl, setForwardingMessage, showToast } = useUiStore();

  if (message.type === 'SYSTEM') {
    return (
      <div className="my-2 flex justify-center px-4">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-center text-[11px] font-medium text-slate-500 dark:bg-[#2f3033] dark:text-slate-400">
          {message.content}
        </span>
      </div>
    );
  }

  const isOwn = message.senderId === currentUserId;
  const senderParticipant = participants.find((p) => p.userId === message.senderId);
  const senderName = getParticipantDisplayName(senderParticipant) || message.sender.displayName;

  // Group reactions by emoji
  const reactionCounts = new Map<string, { count: number; reactedByMe: boolean }>();
  for (const r of message.reactions) {
    const entry = reactionCounts.get(r.emoji) ?? { count: 0, reactedByMe: false };
    entry.count += 1;
    if (r.userId === currentUserId) entry.reactedByMe = true;
    reactionCounts.set(r.emoji, entry);
  }

  const hasDelivered = message.receipts.some(
    (r) => r.userId !== currentUserId && (r.status === 'DELIVERED' || r.status === 'SEEN'),
  );

  // Authentic Messenger grouped corner rounding
  const radiusClass = isOwn
    ? `${isFirstInGroup ? 'rounded-tr-2xl' : 'rounded-tr-md'} ${isLastInGroup ? 'rounded-br-2xl' : 'rounded-br-md'} rounded-l-2xl`
    : `${isFirstInGroup ? 'rounded-tl-2xl' : 'rounded-tl-md'} ${isLastInGroup ? 'rounded-bl-2xl' : 'rounded-bl-md'} rounded-r-2xl`;

  const handleDelete = async (scope: 'me' | 'everyone') => {
    setShowDeleteMenu(false);
    try {
      await deleteMessage(message.id, scope);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete message.');
    }
  };

  return (
    <div
      className={`msg-enter group relative flex flex-col ${isOwn ? 'items-end' : 'items-start'} ${
        isFirstInGroup ? 'mt-2.5' : 'mt-0.5'
      }`}
      onMouseLeave={() => {
        setShowReactions(false);
        setShowDeleteMenu(false);
      }}
    >
      {isGroup && !isOwn && isFirstInGroup && (
        <span className="mb-0.5 ml-11 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {senderName}
        </span>
      )}

      <div
        className={`flex max-w-[85%] items-end gap-2 sm:max-w-[75%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
      >
        {!isOwn && (
          <div className="w-7 shrink-0">
            {isLastInGroup && (
              <Avatar name={senderName} src={message.sender.avatarUrl} size="sm" />
            )}
          </div>
        )}

        <div
          className={`relative flex min-w-0 flex-col ${isOwn ? 'items-end' : 'items-start'}`}
          onClick={() => {
            if (!message.deletedForAll) setActionsOpen((v) => !v);
          }}
        >
          {/* Forwarded indicator */}
          {message.isForwarded && !message.deletedForAll && (
            <span className="mb-0.5 inline-flex items-center gap-1 px-1 text-[10.5px] font-medium text-slate-400">
              <Forward className="h-3 w-3" />
              Forwarded
            </span>
          )}

          {/* Reply quote snippet */}
          {message.replyTo && !message.deletedForAll && (
            <div className="mb-1 max-w-xs truncate rounded-xl bg-slate-100 px-3 py-1 text-[11px] text-slate-500 dark:bg-[#2f3033] dark:text-slate-400">
              <span className="font-semibold">{message.replyTo.senderName}: </span>
              {message.replyTo.deletedForAll
                ? 'Message unsent'
                : message.replyTo.content || 'Attachment'}
            </div>
          )}

          {/* Bubble body */}
          {message.deletedForAll ? (
            <div className="rounded-2xl border border-slate-200 px-3.5 py-2 text-sm italic text-slate-400 dark:border-[#3e4042]">
              {isOwn ? 'You unsent a message' : `${senderName} unsent a message`}
            </div>
          ) : (
            <div className="relative flex flex-col gap-1">
              {message.attachments.length > 0 && (
                <div className={`flex flex-col gap-1.5 ${isOwn ? 'items-end' : 'items-start'}`}>
                  {message.attachments.map((att) =>
                    att.mimeType.startsWith('audio/') ? (
                      <div
                        key={att.id}
                        title={formatMessageTime(message.createdAt)}
                        className={`${radiusClass} px-3 py-2 ${
                          isOwn
                            ? 'shadow-xs'
                            : 'bg-[#f0f2f5] text-slate-900 dark:bg-[#303030] dark:text-[#e4e6eb]'
                        }`}
                        style={
                          isOwn
                            ? { background: theme.bubbleGradient, color: theme.bubbleText }
                            : undefined
                        }
                      >
                        <VoiceMessagePlayer src={att.url} isOwn={isOwn} />
                      </div>
                    ) : att.mimeType.startsWith('image/') ? (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => setLightboxUrl(att.url)}
                        className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-xs transition hover:opacity-95 dark:border-[#3e4042]"
                      >
                        <img
                          src={att.url}
                          alt={att.fileName}
                          className="max-h-64 max-w-[260px] object-cover"
                        />
                      </button>
                    ) : (
                      <a
                        key={att.id}
                        href={att.url}
                        download={att.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition hover:bg-slate-100 dark:border-[#3e4042] dark:bg-[#2f3033] dark:hover:bg-[#3a3b3c]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 max-w-[180px]">
                          <p className="truncate font-medium text-slate-900 dark:text-white">
                            {att.fileName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatFileSize(att.sizeBytes)}
                          </p>
                        </div>
                        <Download className="h-4 w-4 shrink-0 text-slate-400" />
                      </a>
                    ),
                  )}
                </div>
              )}

              {message.content && (
                <div
                  title={formatMessageTime(message.createdAt)}
                  className={`${radiusClass} px-3.5 py-2 text-[14.5px] leading-snug break-words whitespace-pre-wrap ${
                    isOwn
                      ? 'shadow-xs'
                      : 'border border-black/6 bg-white text-[#111318] dark:border-white/6 dark:bg-[#222428] dark:text-[#eceef2]'
                  }`}
                  style={
                    isOwn
                      ? { background: theme.bubbleGradient, color: theme.bubbleText }
                      : undefined
                  }
                >
                  {message.content}
                  {message.isEdited && (
                    <span
                      className={`ml-1.5 text-[10px] ${
                        isOwn ? 'text-white/75' : 'text-slate-400'
                      }`}
                    >
                      (edited)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Reactions pills */}
          {reactionCounts.size > 0 && !message.deletedForAll && (
            <div
              className={`z-10 -mt-1.5 flex flex-wrap gap-1 ${isOwn ? 'justify-end pr-1' : 'justify-start pl-1'}`}
            >
              {Array.from(reactionCounts.entries()).map(([emoji, info]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => void reactToMessage(message.id, emoji)}
                  className={`flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[11px] shadow-xs transition hover:scale-105 ${
                    info.reactedByMe
                      ? 'border-[#0084FF]/40 bg-blue-50 text-blue-700 dark:border-[#0084FF]/50 dark:bg-[#0084FF]/20 dark:text-blue-200'
                      : 'border-black/8 bg-white text-[#111318] dark:border-white/10 dark:bg-[#25272c] dark:text-[#eceef2]'
                  }`}
                >
                  <span>{emoji}</span>
                  {info.count > 1 && <span className="font-semibold">{info.count}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Hover & tap-to-reveal action toolbar */}
        {!message.deletedForAll && (
          <div
            className={`relative mb-1 flex shrink-0 items-center gap-0.5 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100 ${
              actionsOpen || showReactions || showDeleteMenu
                ? 'opacity-100'
                : 'pointer-events-none opacity-0 md:pointer-events-auto'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setShowReactions((v) => !v);
                setShowDeleteMenu(false);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#3a3b3c] dark:hover:text-slate-200"
              title="React"
            >
              <SmilePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setReplyToMessage(message)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#3a3b3c] dark:hover:text-slate-200"
              title="Reply"
            >
              <Reply className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setForwardingMessage(message)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#3a3b3c] dark:hover:text-slate-200"
              title="Forward"
            >
              <Forward className="h-4 w-4" />
            </button>
            {isOwn && message.type === 'TEXT' && (
              <button
                type="button"
                onClick={() => setEditingMessage(message)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#3a3b3c] dark:hover:text-slate-200"
                title="Edit"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowDeleteMenu((v) => !v);
                setShowReactions(false);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
              title="Delete / Unsend"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>

            {showReactions && (
              <div
                className={`absolute bottom-8 z-30 flex max-w-[calc(100vw-2rem)] items-center gap-0.5 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-lg dark:border-[#3e4042] dark:bg-[#242526] ${
                  isOwn ? 'right-0' : 'left-0'
                }`}
              >
                {QUICK_REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setShowReactions(false);
                      void reactToMessage(message.id, emoji);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-lg transition hover:scale-125 hover:bg-slate-100 dark:hover:bg-[#3a3b3c]"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {showDeleteMenu && (
              <div
                className={`absolute bottom-8 z-30 w-44 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-[#3e4042] dark:bg-[#242526] ${
                  isOwn ? 'right-0' : 'left-0'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleDelete('me')}
                  className="w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#3a3b3c]"
                >
                  Remove for me
                </button>
                {isOwn && (
                  <button
                    type="button"
                    onClick={() => void handleDelete('everyone')}
                    className="w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    Unsend for everyone
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delivery status & Seen mini avatars */}
      {isOwn && (seenByParticipants.length > 0 || isLastOwnMessage) && (
        <div className="mt-0.5 flex items-center gap-1 pr-0.5">
          {seenByParticipants.length > 0 ? (
            seenByParticipants.map((p) => (
              <Avatar
                key={p.userId}
                name={getParticipantDisplayName(p)}
                src={p.user.avatarUrl}
                size="xs"
              />
            ))
          ) : (
            <span className="text-slate-400" title={hasDelivered ? 'Delivered' : 'Sent'}>
              {hasDelivered ? (
                <CheckCheck className="h-3.5 w-3.5" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
