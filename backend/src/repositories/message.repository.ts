import type { PrismaClient } from '@prisma/client';
import type { MessageDTO, MessageType, ReactionDTO, ReceiptDTO, ReceiptStatus } from '@messenger/shared';
import type {
  CreateMessageData,
  IMessageRepository,
  ListMessagesOptions,
  MessageMetaRecord,
} from './interfaces.js';
import { mapMessage, mapReaction, mapReceipt, parseDeletedUserIds } from './mappers.js';

const MESSAGE_INCLUDE = {
  sender: true,
  replyTo: { include: { sender: true } },
  attachments: true,
  reactions: { orderBy: { createdAt: 'asc' as const } },
  receipts: true,
};

export class PrismaMessageRepository implements IMessageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(messageId: string, viewerUserId: string): Promise<MessageDTO | null> {
    const msg = await this.prisma.message.findUnique({
      where: { id: messageId },
      include: MESSAGE_INCLUDE,
    });
    if (!msg) return null;
    if (parseDeletedUserIds(msg.deletedForUserIds).includes(viewerUserId)) {
      return null;
    }
    return mapMessage(msg);
  }

  async findMetaById(messageId: string): Promise<MessageMetaRecord | null> {
    const msg = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        type: true,
        deletedForAll: true,
        deletedForUserIds: true,
      },
    });
    if (!msg) return null;
    return {
      id: msg.id,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      type: msg.type as MessageType,
      deletedForAll: msg.deletedForAll,
      deletedForUserIds: parseDeletedUserIds(msg.deletedForUserIds),
    };
  }

  async list(options: ListMessagesOptions): Promise<{
    messages: MessageDTO[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const { conversationId, viewerUserId, limit, cursor, query, mediaOnly } = options;

    let cursorCreatedAt: Date | undefined;
    if (cursor) {
      const cursorMsg = await this.prisma.message.findUnique({
        where: { id: cursor },
        select: { createdAt: true },
      });
      if (cursorMsg) {
        cursorCreatedAt = cursorMsg.createdAt;
      }
    }

    const rows = await this.prisma.message.findMany({
      where: {
        conversationId,
        ...(cursorCreatedAt ? { createdAt: { lt: cursorCreatedAt } } : {}),
        ...(query ? { content: { contains: query }, deletedForAll: false } : {}),
        ...(mediaOnly
          ? {
              deletedForAll: false,
              attachments: { some: {} },
            }
          : {}),
      },
      include: MESSAGE_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const sliced = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? (sliced[sliced.length - 1]?.id ?? null) : null;

    const visible = sliced
      .filter((row) => !parseDeletedUserIds(row.deletedForUserIds).includes(viewerUserId))
      .reverse()
      .map(mapMessage);

    return { messages: visible, nextCursor, hasMore };
  }

  async create(data: CreateMessageData): Promise<MessageDTO> {
    const created = await this.prisma.message.create({
      data: {
        conversationId: data.conversationId,
        senderId: data.senderId,
        type: data.type,
        content: data.content,
        replyToId: data.replyToId ?? null,
        isForwarded: data.isForwarded ?? false,
        ...(data.attachments && data.attachments.length > 0
          ? {
              attachments: {
                create: data.attachments.map((att) => ({
                  url: att.url,
                  fileName: att.fileName,
                  mimeType: att.mimeType,
                  sizeBytes: att.sizeBytes,
                })),
              },
            }
          : {}),
      },
      include: MESSAGE_INCLUDE,
    });
    return mapMessage(created);
  }

  async updateContent(messageId: string, content: string): Promise<MessageDTO> {
    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        content,
        isEdited: true,
        editedAt: new Date(),
      },
      include: MESSAGE_INCLUDE,
    });
    return mapMessage(updated);
  }

  async markDeletedForAll(messageId: string): Promise<MessageDTO> {
    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        deletedForAll: true,
        content: null,
      },
      include: MESSAGE_INCLUDE,
    });
    return mapMessage(updated);
  }

  async addDeletedForUser(messageId: string, userId: string): Promise<void> {
    const current = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { deletedForUserIds: true },
    });
    if (!current) return;
    const existing = new Set(parseDeletedUserIds(current.deletedForUserIds));
    existing.add(userId);
    await this.prisma.message.update({
      where: { id: messageId },
      data: { deletedForUserIds: JSON.stringify(Array.from(existing)) },
    });
  }

  async toggleReaction(
    messageId: string,
    userId: string,
    emoji: string,
  ): Promise<{ reaction: ReactionDTO | null; reactions: ReactionDTO[] }> {
    const existing = await this.prisma.reaction.findUnique({
      where: { messageId_userId: { messageId, userId } },
    });

    let resultReaction: ReactionDTO | null = null;
    if (existing && existing.emoji === emoji) {
      await this.prisma.reaction.delete({
        where: { messageId_userId: { messageId, userId } },
      });
    } else if (existing) {
      const updated = await this.prisma.reaction.update({
        where: { messageId_userId: { messageId, userId } },
        data: { emoji },
      });
      resultReaction = mapReaction(updated);
    } else {
      const created = await this.prisma.reaction.create({
        data: { messageId, userId, emoji },
      });
      resultReaction = mapReaction(created);
    }

    const all = await this.prisma.reaction.findMany({
      where: { messageId },
      orderBy: { createdAt: 'asc' },
    });

    return { reaction: resultReaction, reactions: all.map(mapReaction) };
  }

  async upsertReceipts(
    messageIds: string[],
    userId: string,
    status: ReceiptStatus,
  ): Promise<ReceiptDTO[]> {
    const results: ReceiptDTO[] = [];
    for (const messageId of messageIds) {
      const existing = await this.prisma.messageReceipt.findUnique({
        where: { messageId_userId: { messageId, userId } },
      });
      if (existing && existing.status === 'SEEN' && status === 'DELIVERED') {
        results.push(mapReceipt(existing));
        continue;
      }
      const upserted = await this.prisma.messageReceipt.upsert({
        where: { messageId_userId: { messageId, userId } },
        create: { messageId, userId, status },
        update: { status },
      });
      results.push(mapReceipt(upserted));
    }
    return results;
  }

  async findUnreadMessageIds(conversationId: string, userId: string): Promise<string[]> {
    const messages = await this.prisma.message.findMany({
      where: {
        conversationId,
        senderId: { not: userId },
        type: { not: 'SYSTEM' },
        NOT: {
          receipts: {
            some: {
              userId,
              status: 'SEEN',
            },
          },
        },
      },
      select: { id: true },
    });
    return messages.map((m) => m.id);
  }
}
