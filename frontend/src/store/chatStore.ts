import { create } from 'zustand';
import type {
  ConversationDTO,
  DeleteMessageScope,
  MessageDTO,
  MessageType,
  PublicUserDTO,
  UploadedFileDTO,
} from '@messenger/shared';
import { conversationApi, messageApi, userApi } from '../api/endpoints';
import { connectSocket, getSocket, type MessengerSocket } from '../socket/socketClient';
import { getConversationTitle, getMyParticipant } from '../utils/format';
import { notifyIncomingMessage } from '../utils/notifications';

interface MessagesStateBucket {
  items: MessageDTO[];
  nextCursor: string | null;
  hasMore: boolean;
  isLoading: boolean;
}

export type ConnectionStatus = 'connected' | 'connecting' | 'reconnecting' | 'offline';

interface ChatState {
  conversations: ConversationDTO[];
  archivedConversations: ConversationDTO[];
  activeUsers: PublicUserDTO[];
  activeConversationId: string | null;
  messagesByConv: Record<string, MessagesStateBucket>;
  typingByConv: Record<string, string[]>;
  replyToMessage: MessageDTO | null;
  editingMessage: MessageDTO | null;
  isLoadingConversations: boolean;
  currentUserId: string | null;
  connectionStatus: ConnectionStatus;

  reset: () => void;
  bindSocketAndLoad: (userId: string, accessToken: string) => Promise<void>;
  loadConversations: (archived?: boolean) => Promise<void>;
  loadActiveUsers: () => Promise<void>;
  selectConversation: (conversationId: string) => Promise<void>;
  loadOlderMessages: (conversationId: string) => Promise<void>;
  startDirectChat: (targetUserId: string) => Promise<ConversationDTO>;
  createGroupChat: (name: string, participantIds: string[]) => Promise<ConversationDTO>;
  sendMessage: (payload: {
    conversationId: string;
    type?: MessageType;
    content?: string | null;
    attachments?: UploadedFileDTO[];
  }) => Promise<void>;
  editMessage: (messageId: string, content: string) => Promise<void>;
  deleteMessage: (messageId: string, scope: DeleteMessageScope) => Promise<void>;
  reactToMessage: (messageId: string, emoji: string) => Promise<void>;
  emitTyping: (conversationId: string, isTyping: boolean) => void;
  setReplyToMessage: (msg: MessageDTO | null) => void;
  setEditingMessage: (msg: MessageDTO | null) => void;
  upsertConversation: (conv: ConversationDTO) => void;
  removeConversation: (conversationId: string) => void;
}

function sortConversations(list: ConversationDTO[], userId: string | null): ConversationDTO[] {
  return [...list].sort((a, b) => {
    const aPinned = userId ? (getMyParticipant(a, userId)?.isPinned ?? false) : false;
    const bPinned = userId ? (getMyParticipant(b, userId)?.isPinned ?? false) : false;
    if (aPinned !== bPinned) return aPinned ? -1 : 1;
    const aTime = a.lastMessageAt
      ? new Date(a.lastMessageAt).getTime()
      : new Date(a.createdAt).getTime();
    const bTime = b.lastMessageAt
      ? new Date(b.lastMessageAt).getTime()
      : new Date(b.createdAt).getTime();
    return bTime - aTime;
  });
}

function placeConversation(
  inbox: ConversationDTO[],
  archived: ConversationDTO[],
  incoming: ConversationDTO,
  userId: string | null,
): { conversations: ConversationDTO[]; archivedConversations: ConversationDTO[] } {
  const isArchived = userId ? (getMyParticipant(incoming, userId)?.isArchived ?? false) : false;
  const nextInbox = inbox.filter((c) => c.id !== incoming.id);
  const nextArchived = archived.filter((c) => c.id !== incoming.id);

  if (isArchived) {
    nextArchived.push(incoming);
  } else {
    nextInbox.push(incoming);
  }

  return {
    conversations: sortConversations(nextInbox, userId),
    archivedConversations: sortConversations(nextArchived, userId),
  };
}

let boundSocket: MessengerSocket | null = null;
let onlineListener: (() => void) | null = null;
let offlineListener: (() => void) | null = null;

function detachNetworkListeners(): void {
  if (typeof window === 'undefined') return;
  if (onlineListener) {
    window.removeEventListener('online', onlineListener);
    onlineListener = null;
  }
  if (offlineListener) {
    window.removeEventListener('offline', offlineListener);
    offlineListener = null;
  }
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  archivedConversations: [],
  activeUsers: [],
  activeConversationId: null,
  messagesByConv: {},
  typingByConv: {},
  replyToMessage: null,
  editingMessage: null,
  isLoadingConversations: false,
  currentUserId: null,
  connectionStatus:
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'connecting',

  reset: () => {
    boundSocket = null;
    detachNetworkListeners();
    set({
      conversations: [],
      archivedConversations: [],
      activeUsers: [],
      activeConversationId: null,
      messagesByConv: {},
      typingByConv: {},
      replyToMessage: null,
      editingMessage: null,
      isLoadingConversations: false,
      currentUserId: null,
      connectionStatus:
        typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'connecting',
    });
  },

  bindSocketAndLoad: async (userId, accessToken) => {
    set({
      currentUserId: userId,
      connectionStatus:
        typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'connecting',
    });
    const socket = connectSocket(accessToken);

    if (typeof window !== 'undefined' && !onlineListener) {
      onlineListener = () => {
        const s = getSocket();
        if (s?.connected) {
          set({ connectionStatus: 'connected' });
        } else {
          set({ connectionStatus: 'reconnecting' });
          s?.connect();
        }
      };
      offlineListener = () => {
        set({ connectionStatus: 'offline' });
      };
      window.addEventListener('online', onlineListener);
      window.addEventListener('offline', offlineListener);
    }

    if (boundSocket !== socket) {
      boundSocket = socket;
      socket.removeAllListeners();

      socket.on('connect', () => {
        set({ connectionStatus: 'connected' });
      });

      socket.on('disconnect', () => {
        set({
          connectionStatus:
            typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting',
        });
      });

      socket.on('connect_error', () => {
        set({
          connectionStatus:
            typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting',
        });
      });

      socket.io.off('reconnect_attempt');
      socket.io.off('reconnect');
      socket.io.on('reconnect_attempt', () => {
        set({
          connectionStatus:
            typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting',
        });
      });
      socket.io.on('reconnect', () => {
        set({ connectionStatus: 'connected' });
        const activeId = get().activeConversationId;
        void Promise.all([
          get().loadConversations(false),
          get().loadConversations(true),
          get().loadActiveUsers(),
        ]);
        if (activeId) {
          socket.emit('conversation:join', activeId);
          void conversationApi
            .listMessages(activeId, { limit: 40 })
            .then((res) => {
              set((prev) => ({
                messagesByConv: {
                  ...prev.messagesByConv,
                  [activeId]: {
                    items: res.messages,
                    nextCursor: res.nextCursor,
                    hasMore: res.hasMore,
                    isLoading: false,
                  },
                },
              }));
            })
            .catch(() => {
              // Keep existing messages on transient failure
            });
        }
      });

      if (socket.connected) {
        set({ connectionStatus: 'connected' });
      }

      socket.on('presence:update', ({ userId: targetId, isOnline, lastSeenAt }) => {
        set((state) => {
          const patchConv = (c: ConversationDTO): ConversationDTO => ({
            ...c,
            participants: c.participants.map((p) =>
              p.userId === targetId
                ? { ...p, user: { ...p.user, isOnline, lastSeenAt } }
                : p,
            ),
          });
          return {
            conversations: state.conversations.map(patchConv),
            archivedConversations: state.archivedConversations.map(patchConv),
          };
        });
        void get().loadActiveUsers();
      });

      socket.on('conversation:created', (conv) => {
        set((state) => placeConversation(state.conversations, state.archivedConversations, conv, state.currentUserId));
        socket.emit('conversation:join', conv.id);
      });

      socket.on('conversation:updated', (conv) => {
        set((state) => placeConversation(state.conversations, state.archivedConversations, conv, state.currentUserId));
      });

      socket.on('message:new', (msg) => {
        const state = get();
        const isActive = state.activeConversationId === msg.conversationId;
        const isOwn = msg.senderId === state.currentUserId;

        set((prev) => {
          const bucket = prev.messagesByConv[msg.conversationId];
          const nextItems = bucket
            ? bucket.items.some((m) => m.id === msg.id)
              ? bucket.items
              : [...bucket.items, msg]
            : [msg];

          const patchList = (list: ConversationDTO[]): ConversationDTO[] =>
            sortConversations(
              list.map((c) => {
                if (c.id !== msg.conversationId) return c;
                return {
                  ...c,
                  lastMessage: msg,
                  lastMessageAt: msg.createdAt,
                  unreadCount: isOwn || isActive || msg.type === 'SYSTEM' ? c.unreadCount : c.unreadCount + 1,
                };
              }),
              prev.currentUserId,
            );

          return {
            messagesByConv: {
              ...prev.messagesByConv,
              [msg.conversationId]: {
                items: nextItems,
                nextCursor: bucket?.nextCursor ?? null,
                hasMore: bucket?.hasMore ?? false,
                isLoading: false,
              },
            },
            conversations: patchList(prev.conversations),
            archivedConversations: patchList(prev.archivedConversations),
          };
        });

        if (!isOwn && msg.type !== 'SYSTEM') {
          if (isActive) {
            socket.emit('receipt:seen', { conversationId: msg.conversationId });
          } else {
            socket.emit('receipt:delivered', {
              conversationId: msg.conversationId,
              messageIds: [msg.id],
            });
          }

          const latestState = get();
          const targetConv =
            latestState.conversations.find((c) => c.id === msg.conversationId) ??
            latestState.archivedConversations.find((c) => c.id === msg.conversationId);
          const myParticipant =
            targetConv && latestState.currentUserId
              ? getMyParticipant(targetConv, latestState.currentUserId)
              : undefined;

          if (!myParticipant?.isMuted) {
            const title =
              targetConv && latestState.currentUserId
                ? getConversationTitle(targetConv, latestState.currentUserId)
                : msg.sender.displayName;
            const body = msg.content
              ? targetConv?.type === 'GROUP'
                ? `${msg.sender.displayName}: ${msg.content}`
                : msg.content
              : msg.type === 'AUDIO'
                ? `${msg.sender.displayName} sent a voice message`
                : msg.type === 'IMAGE'
                  ? `${msg.sender.displayName} sent a photo`
                  : `${msg.sender.displayName} sent a file`;

            notifyIncomingMessage({
              title,
              body,
              isActiveConversation: isActive,
              onClick: () => {
                void get().selectConversation(msg.conversationId);
              },
            });
          }
        }
      });

      socket.on('message:updated', (msg) => {
        set((prev) => {
          const bucket = prev.messagesByConv[msg.conversationId];
          const nextMessages = bucket
            ? {
                ...prev.messagesByConv,
                [msg.conversationId]: {
                  ...bucket,
                  items: bucket.items.map((m) => (m.id === msg.id ? msg : m)),
                },
              }
            : prev.messagesByConv;

          const patchList = (list: ConversationDTO[]) =>
            list.map((c) => (c.id === msg.conversationId && c.lastMessage?.id === msg.id ? { ...c, lastMessage: msg } : c));

          return {
            messagesByConv: nextMessages,
            conversations: patchList(prev.conversations),
            archivedConversations: patchList(prev.archivedConversations),
          };
        });
      });

      socket.on('message:deleted', ({ conversationId, messageId, scope, deletedForAll }) => {
        set((prev) => {
          const bucket = prev.messagesByConv[conversationId];
          if (!bucket) return prev;

          const nextItems =
            scope === 'everyone' || deletedForAll
              ? bucket.items.map((m) =>
                  m.id === messageId
                    ? { ...m, content: null, deletedForAll: true, attachments: [], reactions: [] }
                    : m,
                )
              : bucket.items.filter((m) => m.id !== messageId);

          const patchList = (list: ConversationDTO[]) =>
            list.map((c) => {
              if (c.id !== conversationId || c.lastMessage?.id !== messageId) return c;
              if (scope === 'everyone' || deletedForAll) {
                return { ...c, lastMessage: { ...c.lastMessage, content: null, deletedForAll: true } };
              }
              return { ...c, lastMessage: nextItems[nextItems.length - 1] ?? null };
            });

          return {
            messagesByConv: {
              ...prev.messagesByConv,
              [conversationId]: { ...bucket, items: nextItems },
            },
            conversations: patchList(prev.conversations),
            archivedConversations: patchList(prev.archivedConversations),
          };
        });
      });

      socket.on('message:reaction', ({ conversationId, messageId, reactions }) => {
        set((prev) => {
          const bucket = prev.messagesByConv[conversationId];
          if (!bucket) return prev;
          return {
            messagesByConv: {
              ...prev.messagesByConv,
              [conversationId]: {
                ...bucket,
                items: bucket.items.map((m) => (m.id === messageId ? { ...m, reactions } : m)),
              },
            },
          };
        });
      });

      socket.on('typing:update', ({ conversationId, userId: typerId, isTyping }) => {
        set((prev) => {
          if (typerId === prev.currentUserId) return prev;
          const current = prev.typingByConv[conversationId] ?? [];
          const next = isTyping
            ? Array.from(new Set([...current, typerId]))
            : current.filter((id) => id !== typerId);
          return {
            typingByConv: {
              ...prev.typingByConv,
              [conversationId]: next,
            },
          };
        });
      });

      socket.on('receipt:update', ({ conversationId, userId: readerId, status, messageIds, updatedAt }) => {
        const idSet = new Set(messageIds);
        set((prev) => {
          const bucket = prev.messagesByConv[conversationId];
          if (!bucket) return prev;
          return {
            messagesByConv: {
              ...prev.messagesByConv,
              [conversationId]: {
                ...bucket,
                items: bucket.items.map((m) => {
                  if (!idSet.has(m.id)) return m;
                  const filtered = m.receipts.filter((r) => r.userId !== readerId);
                  return {
                    ...m,
                    receipts: [
                      ...filtered,
                      {
                        id: `${m.id}-${readerId}`,
                        messageId: m.id,
                        userId: readerId,
                        status,
                        updatedAt,
                      },
                    ],
                  };
                }),
              },
            },
          };
        });
      });
    }

    await Promise.all([get().loadConversations(false), get().loadConversations(true), get().loadActiveUsers()]);
    const first = get().conversations[0];
    if (first && !get().activeConversationId) {
      await get().selectConversation(first.id);
    }
  },

  loadConversations: async (archived = false) => {
    set({ isLoadingConversations: true });
    try {
      const res = await conversationApi.list(archived);
      set((state) => ({
        ...(archived
          ? { archivedConversations: sortConversations(res.conversations, state.currentUserId) }
          : { conversations: sortConversations(res.conversations, state.currentUserId) }),
        isLoadingConversations: false,
      }));
    } catch {
      set({ isLoadingConversations: false });
    }
  },

  loadActiveUsers: async () => {
    try {
      const res = await userApi.active();
      set({ activeUsers: res.users });
    } catch {
      // Ignore transient error
    }
  },

  selectConversation: async (conversationId) => {
    set((prev) => ({
      activeConversationId: conversationId,
      replyToMessage: null,
      editingMessage: null,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c,
      ),
      archivedConversations: prev.archivedConversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c,
      ),
      messagesByConv: {
        ...prev.messagesByConv,
        [conversationId]: prev.messagesByConv[conversationId] ?? {
          items: [],
          nextCursor: null,
          hasMore: false,
          isLoading: true,
        },
      },
    }));

    getSocket()?.emit('conversation:join', conversationId);

    try {
      const res = await conversationApi.listMessages(conversationId, { limit: 40 });
      set((prev) => ({
        messagesByConv: {
          ...prev.messagesByConv,
          [conversationId]: {
            items: res.messages,
            nextCursor: res.nextCursor,
            hasMore: res.hasMore,
            isLoading: false,
          },
        },
      }));
      await conversationApi.markRead(conversationId);
    } catch {
      set((prev) => ({
        messagesByConv: {
          ...prev.messagesByConv,
          [conversationId]: {
            ...(prev.messagesByConv[conversationId] ?? { items: [], nextCursor: null, hasMore: false }),
            isLoading: false,
          },
        },
      }));
    }
  },

  loadOlderMessages: async (conversationId) => {
    const bucket = get().messagesByConv[conversationId];
    if (!bucket || !bucket.hasMore || !bucket.nextCursor || bucket.isLoading) return;

    set((prev) => ({
      messagesByConv: {
        ...prev.messagesByConv,
        [conversationId]: { ...bucket, isLoading: true },
      },
    }));

    try {
      const res = await conversationApi.listMessages(conversationId, {
        limit: 40,
        cursor: bucket.nextCursor,
      });
      set((prev) => {
        const current = prev.messagesByConv[conversationId];
        const existingIds = new Set(current?.items.map((m) => m.id) ?? []);
        const prepended = res.messages.filter((m) => !existingIds.has(m.id));
        return {
          messagesByConv: {
            ...prev.messagesByConv,
            [conversationId]: {
              items: [...prepended, ...(current?.items ?? [])],
              nextCursor: res.nextCursor,
              hasMore: res.hasMore,
              isLoading: false,
            },
          },
        };
      });
    } catch {
      set((prev) => ({
        messagesByConv: {
          ...prev.messagesByConv,
          [conversationId]: { ...bucket, isLoading: false },
        },
      }));
    }
  },

  startDirectChat: async (targetUserId) => {
    const res = await conversationApi.getOrCreateDirect(targetUserId);
    get().upsertConversation(res.conversation);
    await get().selectConversation(res.conversation.id);
    return res.conversation;
  },

  createGroupChat: async (name, participantIds) => {
    const res = await conversationApi.createGroup({ name, participantIds });
    get().upsertConversation(res.conversation);
    await get().selectConversation(res.conversation.id);
    return res.conversation;
  },

  sendMessage: async ({ conversationId, type, content, attachments }) => {
    const replyToId = get().replyToMessage?.id ?? null;
    set({ replyToMessage: null });

    const socket = getSocket();
    if (socket?.connected) {
      await new Promise<void>((resolve, reject) => {
        socket.emit(
          'message:send',
          { conversationId, type, content: content ?? null, replyToId, attachments },
          (res) => {
            if (res.ok) resolve();
            else reject(new Error(res.error ?? 'Failed to send message.'));
          },
        );
      });
    } else {
      await conversationApi.sendMessage(conversationId, {
        type,
        content: content ?? null,
        replyToId,
        attachments,
      });
    }
  },

  editMessage: async (messageId, content) => {
    set({ editingMessage: null });
    const socket = getSocket();
    if (socket?.connected) {
      await new Promise<void>((resolve, reject) => {
        socket.emit('message:edit', { messageId, content }, (res) => {
          if (res.ok) resolve();
          else reject(new Error(res.error ?? 'Failed to edit message.'));
        });
      });
    } else {
      await messageApi.edit(messageId, content);
    }
  },

  deleteMessage: async (messageId, scope) => {
    const socket = getSocket();
    if (socket?.connected) {
      await new Promise<void>((resolve, reject) => {
        socket.emit('message:delete', { messageId, scope }, (res) => {
          if (res.ok) resolve();
          else reject(new Error(res.error ?? 'Failed to delete message.'));
        });
      });
    } else {
      await messageApi.delete(messageId, scope);
    }
  },

  reactToMessage: async (messageId, emoji) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('message:react', { messageId, emoji });
    } else {
      await messageApi.react(messageId, emoji);
    }
  },

  emitTyping: (conversationId, isTyping) => {
    const socket = getSocket();
    if (!socket?.connected) return;
    socket.emit(isTyping ? 'typing:start' : 'typing:stop', { conversationId });
  },

  setReplyToMessage: (msg) => set({ replyToMessage: msg, editingMessage: null }),
  setEditingMessage: (msg) => set({ editingMessage: msg, replyToMessage: null }),

  upsertConversation: (conv) => {
    set((state) => placeConversation(state.conversations, state.archivedConversations, conv, state.currentUserId));
  },

  removeConversation: (conversationId) => {
    set((state) => ({
      conversations: state.conversations.filter((c) => c.id !== conversationId),
      archivedConversations: state.archivedConversations.filter((c) => c.id !== conversationId),
      activeConversationId:
        state.activeConversationId === conversationId ? null : state.activeConversationId,
    }));
  },
}));
