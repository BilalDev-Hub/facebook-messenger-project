import type {
  DeleteMessageScope,
  MessageDTO,
  MessageType,
  PaginatedMessagesResponse,
  ReactionDTO,
  UploadedFileDTO,
} from '@messenger/shared';
import { AppError } from '../errors/AppError.js';
import type {
  IBlockRepository,
  IConversationRepository,
  IMessageRepository,
  RealtimeEmitter,
} from '../repositories/interfaces.js';

export interface SendMessageInput {
  conversationId: string;
  type?: MessageType;
  content?: string | null;
  replyToId?: string | null;
  isForwarded?: boolean;
  attachments?: UploadedFileDTO[];
}

export class MessageService {
  constructor(
    private readonly messageRepo: IMessageRepository,
    private readonly conversationRepo: IConversationRepository,
    private readonly blockRepo: IBlockRepository,
    private readonly getEmitter?: () => RealtimeEmitter | null,
  ) {}

  async listMessages(
    conversationId: string,
    userId: string,
    options: { limit?: number; cursor?: string; query?: string; mediaOnly?: boolean },
  ): Promise<PaginatedMessagesResponse> {
    const isMember = await this.conversationRepo.isParticipant(conversationId, userId);
    if (!isMember) {
      throw AppError.forbidden('You are not a member of this conversation.');
    }

    const limit = Math.min(Math.max(options.limit ?? 40, 1), 100);
    return this.messageRepo.list({
      conversationId,
      viewerUserId: userId,
      limit,
      cursor: options.cursor,
      query: options.query?.trim() || undefined,
      mediaOnly: options.mediaOnly,
    });
  }

  async sendMessage(senderId: string, input: SendMessageInput): Promise<MessageDTO> {
    const conversation = await this.conversationRepo.findByIdForUser(input.conversationId, senderId);
    if (!conversation) {
      throw AppError.forbidden('You are not a member of this conversation.');
    }

    if (conversation.type === 'DIRECT') {
      const other = conversation.participants.find((p) => p.userId !== senderId);
      if (other) {
        const block = await this.blockRepo.getBlockStatus(senderId, other.userId);
        if (block.isBlockedByA || block.isBlockedByB) {
          throw AppError.forbidden('Messages cannot be sent in this conversation because a user is blocked.');
        }
      }
    }

    const trimmedContent = input.content?.trim() ?? null;
    const attachments = input.attachments ?? [];
    if (!trimmedContent && attachments.length === 0) {
      throw AppError.badRequest('Message must contain text or an attachment.');
    }

    let messageType: MessageType = input.type ?? 'TEXT';
    if (messageType === 'SYSTEM') {
      messageType = 'TEXT';
    }
    if (attachments.length > 0 && !input.type) {
      const hasAudio = attachments.some((a) => a.mimeType.startsWith('audio/'));
      const hasImage = attachments.some((a) => a.mimeType.startsWith('image/'));
      messageType = hasAudio ? 'AUDIO' : hasImage ? 'IMAGE' : 'FILE';
    }

    if (input.replyToId) {
      const replyMeta = await this.messageRepo.findMetaById(input.replyToId);
      if (!replyMeta || replyMeta.conversationId !== input.conversationId) {
        throw AppError.badRequest('Replied message does not exist in this conversation.');
      }
    }

    const created = await this.messageRepo.create({
      conversationId: input.conversationId,
      senderId,
      type: messageType,
      content: trimmedContent,
      replyToId: input.replyToId ?? null,
      isForwarded: input.isForwarded ?? false,
      attachments,
    });

    const now = new Date(created.createdAt);
    await this.conversationRepo.touchLastMessageAt(input.conversationId, now);
    await this.conversationRepo.updateLastReadAt(input.conversationId, senderId, now);

    this.getEmitter?.()?.emitToConversation(input.conversationId, 'message:new', created);
    return created;
  }

  async editMessage(userId: string, messageId: string, content: string): Promise<MessageDTO> {
    const meta = await this.messageRepo.findMetaById(messageId);
    if (!meta) {
      throw AppError.notFound('Message not found.');
    }
    if (meta.senderId !== userId) {
      throw AppError.forbidden('You can only edit your own messages.');
    }
    if (meta.deletedForAll) {
      throw AppError.badRequest('Cannot edit an unsent message.');
    }
    if (meta.type !== 'TEXT') {
      throw AppError.badRequest('Only text messages can be edited.');
    }

    const trimmed = content.trim();
    if (!trimmed) {
      throw AppError.badRequest('Message content cannot be empty.');
    }

    const updated = await this.messageRepo.updateContent(messageId, trimmed);
    this.getEmitter?.()?.emitToConversation(meta.conversationId, 'message:updated', updated);
    return updated;
  }

  async deleteMessage(
    userId: string,
    messageId: string,
    scope: DeleteMessageScope,
  ): Promise<{ conversationId: string; deletedForAll: boolean }> {
    const meta = await this.messageRepo.findMetaById(messageId);
    if (!meta) {
      throw AppError.notFound('Message not found.');
    }
    const isMember = await this.conversationRepo.isParticipant(meta.conversationId, userId);
    if (!isMember) {
      throw AppError.forbidden('You are not a member of this conversation.');
    }

    if (scope === 'everyone') {
      if (meta.senderId !== userId) {
        throw AppError.forbidden('You can only unsend your own messages for everyone.');
      }
      if (meta.type === 'SYSTEM') {
        throw AppError.badRequest('System messages cannot be unsent.');
      }
      await this.messageRepo.markDeletedForAll(messageId);
      this.getEmitter?.()?.emitToConversation(meta.conversationId, 'message:deleted', {
        conversationId: meta.conversationId,
        messageId,
        scope: 'everyone',
        deletedForAll: true,
      });
      return { conversationId: meta.conversationId, deletedForAll: true };
    }

    await this.messageRepo.addDeletedForUser(messageId, userId);
    this.getEmitter?.()?.emitToUser(userId, 'message:deleted', {
      conversationId: meta.conversationId,
      messageId,
      scope: 'me',
      deletedForAll: false,
    });
    return { conversationId: meta.conversationId, deletedForAll: false };
  }

  async toggleReaction(
    userId: string,
    messageId: string,
    emoji: string,
  ): Promise<{ conversationId: string; reaction: ReactionDTO | null; reactions: ReactionDTO[] }> {
    const meta = await this.messageRepo.findMetaById(messageId);
    if (!meta) {
      throw AppError.notFound('Message not found.');
    }
    const isMember = await this.conversationRepo.isParticipant(meta.conversationId, userId);
    if (!isMember) {
      throw AppError.forbidden('You are not a member of this conversation.');
    }
    if (meta.deletedForAll) {
      throw AppError.badRequest('Cannot react to an unsent message.');
    }

    const { reaction, reactions } = await this.messageRepo.toggleReaction(messageId, userId, emoji);
    this.getEmitter?.()?.emitToConversation(meta.conversationId, 'message:reaction', {
      conversationId: meta.conversationId,
      messageId,
      userId,
      reaction,
      reactions,
    });
    return { conversationId: meta.conversationId, reaction, reactions };
  }

  async forwardMessage(
    userId: string,
    messageId: string,
    targetConversationIds: string[],
  ): Promise<MessageDTO[]> {
    const source = await this.messageRepo.findById(messageId, userId);
    if (!source) {
      throw AppError.notFound('Message not found.');
    }

    const isSourceMember = await this.conversationRepo.isParticipant(source.conversationId, userId);
    if (!isSourceMember) {
      throw AppError.forbidden('You are not a member of the source conversation.');
    }

    if (source.deletedForAll || source.type === 'SYSTEM') {
      throw AppError.badRequest('This message cannot be forwarded.');
    }

    const uniqueTargets = Array.from(new Set(targetConversationIds));
    const forwarded: MessageDTO[] = [];

    for (const targetConversationId of uniqueTargets) {
      const created = await this.sendMessage(userId, {
        conversationId: targetConversationId,
        type: source.type,
        content: source.content,
        attachments: source.attachments.map(({ url, fileName, mimeType, sizeBytes }) => ({
          url,
          fileName,
          mimeType,
          sizeBytes,
        })),
        isForwarded: true,
      });
      forwarded.push(created);
    }

    return forwarded;
  }

  async markDelivered(userId: string, conversationId: string, messageIds: string[]): Promise<void> {
    const isMember = await this.conversationRepo.isParticipant(conversationId, userId);
    if (!isMember || messageIds.length === 0) return;

    await this.messageRepo.upsertReceipts(messageIds, userId, 'DELIVERED');
    this.getEmitter?.()?.emitToConversation(conversationId, 'receipt:update', {
      conversationId,
      userId,
      status: 'DELIVERED',
      messageIds,
      updatedAt: new Date().toISOString(),
    });
  }

  async markConversationSeen(userId: string, conversationId: string): Promise<string[]> {
    const isMember = await this.conversationRepo.isParticipant(conversationId, userId);
    if (!isMember) {
      throw AppError.forbidden('You are not a member of this conversation.');
    }

    const now = new Date();
    const unreadIds = await this.messageRepo.findUnreadMessageIds(conversationId, userId);
    if (unreadIds.length > 0) {
      await this.messageRepo.upsertReceipts(unreadIds, userId, 'SEEN');
    }
    await this.conversationRepo.updateLastReadAt(conversationId, userId, now);

    if (unreadIds.length > 0) {
      this.getEmitter?.()?.emitToConversation(conversationId, 'receipt:update', {
        conversationId,
        userId,
        status: 'SEEN',
        messageIds: unreadIds,
        updatedAt: now.toISOString(),
      });
    }
    return unreadIds;
  }
}
