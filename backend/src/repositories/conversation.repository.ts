import type { PrismaClient } from '@prisma/client';
import type { ChatThemeId, ConversationDTO, ConversationType, ParticipantRole } from '@messenger/shared';
import type {
  CreateConversationData,
  IConversationRepository,
  UpdateConversationData,
  UpdateParticipantPrefsData,
} from './interfaces.js';
import { mapMessage, mapParticipant, parseDeletedUserIds } from './mappers.js';

const CONVERSATION_INCLUDE = {
  participants: {
    include: { user: true },
    orderBy: { joinedAt: 'asc' as const },
  },
  messages: {
    include: {
      sender: true,
      replyTo: { include: { sender: true } },
      attachments: true,
      reactions: true,
      receipts: true,
    },
    orderBy: { createdAt: 'desc' as const },
    take: 10,
  },
};

export class PrismaConversationRepository implements IConversationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private async hydrateConversation(
    conv: Awaited<ReturnType<typeof this.fetchConversationById>>,
    viewerUserId: string,
  ): Promise<ConversationDTO> {
    if (!conv) {
      throw new Error('Conversation record missing during hydration.');
    }

    const viewerParticipant = conv.participants.find((p) => p.userId === viewerUserId);
    const lastMessageRow =
      conv.messages.find((m) => !parseDeletedUserIds(m.deletedForUserIds).includes(viewerUserId)) ??
      null;

    const unreadCount = await this.prisma.message.count({
      where: {
        conversationId: conv.id,
        senderId: { not: viewerUserId },
        type: { not: 'SYSTEM' },
        ...(viewerParticipant?.lastReadAt
          ? { createdAt: { gt: viewerParticipant.lastReadAt } }
          : {}),
      },
    });

    let isBlockedByMe = false;
    let isBlockingMe = false;
    if (conv.type === 'DIRECT') {
      const other = conv.participants.find((p) => p.userId !== viewerUserId);
      if (other) {
        const blocks = await this.prisma.blockedUser.findMany({
          where: {
            OR: [
              { blockerId: viewerUserId, blockedId: other.userId },
              { blockerId: other.userId, blockedId: viewerUserId },
            ],
          },
        });
        isBlockedByMe = blocks.some((b) => b.blockerId === viewerUserId);
        isBlockingMe = blocks.some((b) => b.blockerId === other.userId);
      }
    }

    return {
      id: conv.id,
      type: conv.type as ConversationType,
      name: conv.name,
      avatarUrl: conv.avatarUrl,
      themeId: conv.themeId as ChatThemeId,
      quickEmoji: conv.quickEmoji,
      createdById: conv.createdById,
      lastMessageAt: conv.lastMessageAt ? conv.lastMessageAt.toISOString() : null,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
      participants: conv.participants.map(mapParticipant),
      lastMessage: lastMessageRow ? mapMessage(lastMessageRow) : null,
      unreadCount,
      isBlockedByMe,
      isBlockingMe,
    };
  }

  private async fetchConversationById(conversationId: string) {
    return this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: CONVERSATION_INCLUDE,
    });
  }

  async findByIdForUser(conversationId: string, userId: string): Promise<ConversationDTO | null> {
    const conv = await this.fetchConversationById(conversationId);
    if (!conv) return null;
    const isMember = conv.participants.some((p) => p.userId === userId);
    if (!isMember) return null;
    return this.hydrateConversation(conv, userId);
  }

  async findDirectBetween(userAId: string, userBId: string): Promise<ConversationDTO | null> {
    const candidates = await this.prisma.conversation.findMany({
      where: {
        type: 'DIRECT',
        AND: [
          { participants: { some: { userId: userAId } } },
          { participants: { some: { userId: userBId } } },
        ],
      },
      include: CONVERSATION_INCLUDE,
    });

    const exact = candidates.find((c) => c.participants.length === 2);
    return exact ? this.hydrateConversation(exact, userAId) : null;
  }

  async listForUser(userId: string, archived = false): Promise<ConversationDTO[]> {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        participants: {
          some: { userId, isArchived: archived },
        },
      },
      include: CONVERSATION_INCLUDE,
    });

    const hydrated = await Promise.all(
      conversations.map((conv) => this.hydrateConversation(conv, userId)),
    );

    hydrated.sort((a, b) => {
      const aPinned = a.participants.find((p) => p.userId === userId)?.isPinned ?? false;
      const bPinned = b.participants.find((p) => p.userId === userId)?.isPinned ?? false;
      if (aPinned !== bPinned) return aPinned ? -1 : 1;
      const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : new Date(a.createdAt).getTime();
      const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : new Date(b.createdAt).getTime();
      return bTime - aTime;
    });

    return hydrated;
  }

  async listIdsForUser(userId: string): Promise<string[]> {
    const rows = await this.prisma.participant.findMany({
      where: { userId },
      select: { conversationId: true },
    });
    return rows.map((r) => r.conversationId);
  }

  async create(data: CreateConversationData): Promise<ConversationDTO> {
    const conv = await this.prisma.conversation.create({
      data: {
        type: data.type,
        name: data.name ?? null,
        avatarUrl: data.avatarUrl ?? null,
        createdById: data.createdById ?? null,
        lastMessageAt: new Date(),
        participants: {
          create: data.participants.map((p) => ({
            userId: p.userId,
            role: p.role,
          })),
        },
      },
      include: CONVERSATION_INCLUDE,
    });

    const viewerId = data.createdById ?? data.participants[0]?.userId ?? '';
    return this.hydrateConversation(conv, viewerId);
  }

  async updateMetadata(conversationId: string, data: UpdateConversationData): Promise<void> {
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
        ...(data.themeId !== undefined ? { themeId: data.themeId } : {}),
        ...(data.quickEmoji !== undefined ? { quickEmoji: data.quickEmoji } : {}),
      },
    });
  }

  async updateParticipantPreferences(
    conversationId: string,
    userId: string,
    data: UpdateParticipantPrefsData,
  ): Promise<void> {
    await this.prisma.participant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: {
        ...(data.isMuted !== undefined ? { isMuted: data.isMuted } : {}),
        ...(data.isArchived !== undefined ? { isArchived: data.isArchived } : {}),
        ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
      },
    });
  }

  async updateParticipantNickname(
    conversationId: string,
    targetUserId: string,
    nickname: string | null,
  ): Promise<void> {
    await this.prisma.participant.update({
      where: { conversationId_userId: { conversationId, userId: targetUserId } },
      data: { nickname },
    });
  }

  async addParticipants(conversationId: string, userIds: string[]): Promise<void> {
    for (const userId of userIds) {
      await this.prisma.participant.upsert({
        where: { conversationId_userId: { conversationId, userId } },
        create: { conversationId, userId, role: 'MEMBER' },
        update: {},
      });
    }
  }

  async removeParticipant(conversationId: string, userId: string): Promise<void> {
    await this.prisma.participant.deleteMany({
      where: { conversationId, userId },
    });
  }

  async isParticipant(conversationId: string, userId: string): Promise<boolean> {
    const found = await this.prisma.participant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true },
    });
    return found !== null;
  }

  async getParticipantRole(conversationId: string, userId: string): Promise<ParticipantRole | null> {
    const found = await this.prisma.participant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { role: true },
    });
    return found ? (found.role as ParticipantRole) : null;
  }

  async touchLastMessageAt(conversationId: string, timestamp: Date): Promise<void> {
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: timestamp },
    });
  }

  async updateLastReadAt(conversationId: string, userId: string, timestamp: Date): Promise<void> {
    await this.prisma.participant.updateMany({
      where: { conversationId, userId },
      data: { lastReadAt: timestamp },
    });
  }
}
