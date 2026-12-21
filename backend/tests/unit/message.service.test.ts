import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversationDTO, MessageDTO, ReactionDTO, UploadedFileDTO } from '@messenger/shared';
import type {
  IBlockRepository,
  IConversationRepository,
  IMessageRepository,
  MessageMetaRecord,
  RealtimeEmitter,
} from '../../src/repositories/interfaces.js';
import { MessageService } from '../../src/services/message.service.js';

function makeConversation(id: string, memberIds: string[]): ConversationDTO {
  const now = new Date().toISOString();
  return {
    id,
    type: 'DIRECT',
    name: null,
    avatarUrl: null,
    themeId: 'classic',
    quickEmoji: '👍',
    createdById: memberIds[0] ?? null,
    lastMessageAt: now,
    createdAt: now,
    updatedAt: now,
    participants: memberIds.map((userId) => ({
      id: `p-${userId}`,
      conversationId: id,
      userId,
      role: 'MEMBER',
      nickname: null,
      isMuted: false,
      isArchived: false,
      isPinned: false,
      joinedAt: now,
      lastReadAt: null,
      user: {
        id: userId,
        username: userId,
        displayName: userId.toUpperCase(),
        avatarUrl: null,
        bio: null,
        isOnline: true,
        lastSeenAt: now,
      },
    })),
    lastMessage: null,
    unreadCount: 0,
    isBlockedByMe: false,
    isBlockingMe: false,
  };
}

describe('MessageService (Unit with Mocked Repositories)', () => {
  let messageMeta: Map<string, MessageMetaRecord>;
  let messages: Map<string, MessageDTO>;
  let reactions: Map<string, ReactionDTO[]>;
  let blockedPairs: Set<string>;
  let emitter: RealtimeEmitter;
  let messageService: MessageService;
  let idSeq: number;

  beforeEach(() => {
    messageMeta = new Map();
    messages = new Map();
    reactions = new Map();
    blockedPairs = new Set();
    idSeq = 1;

    const conv = makeConversation('conv-1', ['u1', 'u2']);

    const conversationRepo: IConversationRepository = {
      findByIdForUser: vi.fn(async (cid, uid) =>
        cid === conv.id && (uid === 'u1' || uid === 'u2') ? conv : null,
      ),
      findDirectBetween: vi.fn(async () => conv),
      listForUser: vi.fn(async () => [conv]),
      listIdsForUser: vi.fn(async () => [conv.id]),
      create: vi.fn(async () => conv),
      updateMetadata: vi.fn(),
      updateParticipantPreferences: vi.fn(),
      updateParticipantNickname: vi.fn(),
      addParticipants: vi.fn(),
      removeParticipant: vi.fn(),
      isParticipant: vi.fn(async (cid, uid) => cid === conv.id && (uid === 'u1' || uid === 'u2')),
      getParticipantRole: vi.fn(async () => 'MEMBER' as const),
      touchLastMessageAt: vi.fn(),
      updateLastReadAt: vi.fn(),
    };

    const messageRepo: IMessageRepository = {
      findById: vi.fn(async (id) => messages.get(id) ?? null),
      findMetaById: vi.fn(async (id) => messageMeta.get(id) ?? null),
      list: vi.fn(async () => ({ messages: Array.from(messages.values()), nextCursor: null, hasMore: false })),
      create: vi.fn(async (data) => {
        const now = new Date().toISOString();
        const id = `msg-${idSeq++}`;
        const dto: MessageDTO = {
          id,
          conversationId: data.conversationId,
          senderId: data.senderId,
          sender: {
            id: data.senderId,
            username: data.senderId,
            displayName: data.senderId.toUpperCase(),
            avatarUrl: null,
            bio: null,
            isOnline: true,
            lastSeenAt: now,
          },
          type: data.type,
          content: data.content,
          replyToId: data.replyToId ?? null,
          replyTo: null,
          isEdited: false,
          editedAt: null,
          isForwarded: data.isForwarded ?? false,
          deletedForAll: false,
          attachments: (data.attachments ?? []).map((att: UploadedFileDTO, idx: number) => ({
            id: `att-${idSeq}-${idx}`,
            messageId: id,
            url: att.url,
            fileName: att.fileName,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
            createdAt: now,
          })),
          reactions: [],
          receipts: [],
          createdAt: now,
          updatedAt: now,
        };
        messages.set(id, dto);
        messageMeta.set(id, {
          id,
          conversationId: data.conversationId,
          senderId: data.senderId,
          type: data.type,
          deletedForAll: false,
          deletedForUserIds: [],
        });
        return dto;
      }),
      updateContent: vi.fn(async (id, content) => {
        const m = messages.get(id)!;
        const updated = { ...m, content, isEdited: true, editedAt: new Date().toISOString() };
        messages.set(id, updated);
        return updated;
      }),
      markDeletedForAll: vi.fn(async (id) => {
        const meta = messageMeta.get(id)!;
        meta.deletedForAll = true;
        const m = messages.get(id)!;
        const updated = { ...m, content: null, deletedForAll: true };
        messages.set(id, updated);
        return updated;
      }),
      addDeletedForUser: vi.fn(async (id, userId) => {
        messageMeta.get(id)?.deletedForUserIds.push(userId);
      }),
      toggleReaction: vi.fn(async (messageId, userId, emoji) => {
        const list = reactions.get(messageId) ?? [];
        const existingIdx = list.findIndex((r) => r.userId === userId);
        let reaction: ReactionDTO | null = null;
        if (existingIdx >= 0 && list[existingIdx].emoji === emoji) {
          list.splice(existingIdx, 1);
        } else {
          if (existingIdx >= 0) list.splice(existingIdx, 1);
          reaction = {
            id: `rx-${idSeq++}`,
            messageId,
            userId,
            emoji,
            createdAt: new Date().toISOString(),
          };
          list.push(reaction);
        }
        reactions.set(messageId, list);
        return { reaction, reactions: [...list] };
      }),
      upsertReceipts: vi.fn(async () => []),
      findUnreadMessageIds: vi.fn(async () => []),
    };

    const blockRepo: IBlockRepository = {
      isBlocked: vi.fn(async (a, b) => blockedPairs.has(`${a}:${b}`)),
      getBlockStatus: vi.fn(async (a, b) => ({
        isBlockedByA: blockedPairs.has(`${a}:${b}`),
        isBlockedByB: blockedPairs.has(`${b}:${a}`),
      })),
      block: vi.fn(async (a, b) => {
        blockedPairs.add(`${a}:${b}`);
      }),
      unblock: vi.fn(async (a, b) => {
        blockedPairs.delete(`${a}:${b}`);
      }),
      listBlockedUsers: vi.fn(async () => []),
    };

    emitter = {
      emitToConversation: vi.fn(),
      emitToUser: vi.fn(),
      emitGlobal: vi.fn(),
      joinUserToConversation: vi.fn(),
      leaveUserFromConversation: vi.fn(),
    };

    messageService = new MessageService(messageRepo, conversationRepo, blockRepo, () => emitter);
  });

  it('sends a message and emits message:new to the conversation room', async () => {
    const msg = await messageService.sendMessage('u1', {
      conversationId: 'conv-1',
      content: 'Hello Sara!',
    });

    expect(msg.content).toBe('Hello Sara!');
    expect(emitter.emitToConversation).toHaveBeenCalledWith('conv-1', 'message:new', msg);
  });

  it('rejects sending a message when blocked', async () => {
    blockedPairs.add('u2:u1');

    await expect(
      messageService.sendMessage('u1', {
        conversationId: 'conv-1',
        content: 'Can you see this?',
      }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('allows only the sender to edit a message', async () => {
    const msg = await messageService.sendMessage('u1', {
      conversationId: 'conv-1',
      content: 'Original text',
    });

    await expect(messageService.editMessage('u2', msg.id, 'Hacked')).rejects.toMatchObject({
      statusCode: 403,
    });

    const edited = await messageService.editMessage('u1', msg.id, 'Updated text');
    expect(edited.content).toBe('Updated text');
    expect(edited.isEdited).toBe(true);
  });

  it('supports delete for me vs unsend for everyone', async () => {
    const msg = await messageService.sendMessage('u1', {
      conversationId: 'conv-1',
      content: 'Secret',
    });

    await messageService.deleteMessage('u2', msg.id, 'me');
    expect(messageMeta.get(msg.id)?.deletedForUserIds).toContain('u2');
    expect(messageMeta.get(msg.id)?.deletedForAll).toBe(false);

    await expect(messageService.deleteMessage('u2', msg.id, 'everyone')).rejects.toMatchObject({
      statusCode: 403,
    });

    const res = await messageService.deleteMessage('u1', msg.id, 'everyone');
    expect(res.deletedForAll).toBe(true);
    expect(messageMeta.get(msg.id)?.deletedForAll).toBe(true);
  });

  it('toggles reactions cleanly', async () => {
    const msg = await messageService.sendMessage('u1', {
      conversationId: 'conv-1',
      content: 'React to me',
    });

    const first = await messageService.toggleReaction('u2', msg.id, '❤️');
    expect(first.reactions).toHaveLength(1);
    expect(first.reactions[0].emoji).toBe('❤️');

    const second = await messageService.toggleReaction('u2', msg.id, '❤️');
    expect(second.reactions).toHaveLength(0);
  });

  it('auto-detects AUDIO message type for voice note attachments', async () => {
    const msg = await messageService.sendMessage('u1', {
      conversationId: 'conv-1',
      attachments: [
        {
          url: '/uploads/voice.webm',
          fileName: 'voice-note.webm',
          mimeType: 'audio/webm;codecs=opus',
          sizeBytes: 2048,
        },
      ],
    });

    expect(msg.type).toBe('AUDIO');
    expect(msg.attachments).toHaveLength(1);
    expect(msg.isForwarded).toBe(false);
  });

  it('forwards a message with isForwarded=true and rejects unsent messages', async () => {
    const msg = await messageService.sendMessage('u1', {
      conversationId: 'conv-1',
      content: 'Important update',
    });

    const forwarded = await messageService.forwardMessage('u2', msg.id, ['conv-1', 'conv-1']);
    expect(forwarded).toHaveLength(1);
    expect(forwarded[0].content).toBe('Important update');
    expect(forwarded[0].isForwarded).toBe(true);
    expect(forwarded[0].senderId).toBe('u2');

    await messageService.deleteMessage('u1', msg.id, 'everyone');
    await expect(
      messageService.forwardMessage('u2', msg.id, ['conv-1']),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
