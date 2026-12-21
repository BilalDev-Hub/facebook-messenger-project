import type { ChatThemeId, ConversationDTO } from '@messenger/shared';
import { AppError } from '../errors/AppError.js';
import type {
  IConversationRepository,
  IMessageRepository,
  IUserRepository,
  RealtimeEmitter,
  UpdateParticipantPrefsData,
} from '../repositories/interfaces.js';

export interface CreateGroupInput {
  name: string;
  participantIds: string[];
  avatarUrl?: string | null;
}

export interface UpdateConversationInput {
  name?: string | null;
  avatarUrl?: string | null;
  themeId?: ChatThemeId;
  quickEmoji?: string;
}

export class ConversationService {
  constructor(
    private readonly conversationRepo: IConversationRepository,
    private readonly messageRepo: IMessageRepository,
    private readonly userRepo: IUserRepository,
    private readonly getEmitter?: () => RealtimeEmitter | null,
  ) {}

  private async emitConversationUpdateToMembers(
    conversationId: string,
    event: 'conversation:created' | 'conversation:updated',
  ): Promise<void> {
    const emitter = this.getEmitter?.();
    if (!emitter) return;
    const anyView = await this.conversationRepo.listIdsForUser;
    void anyView;

    // Fetch via a known member when available using repository lookup.
    // Callers pass the updated ConversationDTO to emit per-member views directly.
    void conversationId;
    void event;
  }

  private async notifyMembers(
    conversation: ConversationDTO,
    event: 'conversation:created' | 'conversation:updated',
  ): Promise<void> {
    const emitter = this.getEmitter?.();
    if (!emitter) return;
    await Promise.all(
      conversation.participants.map(async (p) => {
        if (event === 'conversation:created') {
          emitter.joinUserToConversation(p.userId, conversation.id);
        }
        const memberView = await this.conversationRepo.findByIdForUser(conversation.id, p.userId);
        if (memberView) {
          emitter.emitToUser(p.userId, event, memberView);
        }
      }),
    );
  }

  private async createSystemMessage(
    conversationId: string,
    actorId: string,
    content: string,
  ): Promise<void> {
    const message = await this.messageRepo.create({
      conversationId,
      senderId: actorId,
      type: 'SYSTEM',
      content,
    });
    await this.conversationRepo.touchLastMessageAt(conversationId, new Date(message.createdAt));
    this.getEmitter?.()?.emitToConversation(conversationId, 'message:new', message);
  }

  async listConversations(userId: string, archived = false): Promise<ConversationDTO[]> {
    return this.conversationRepo.listForUser(userId, archived);
  }

  async getConversation(conversationId: string, userId: string): Promise<ConversationDTO> {
    const conversation = await this.conversationRepo.findByIdForUser(conversationId, userId);
    if (!conversation) {
      throw AppError.notFound('Conversation not found.');
    }
    return conversation;
  }

  async getOrCreateDirect(userId: string, targetUserId: string): Promise<ConversationDTO> {
    if (userId === targetUserId) {
      throw AppError.badRequest('Cannot start a direct conversation with yourself.');
    }
    const targetUser = await this.userRepo.findById(targetUserId);
    if (!targetUser) {
      throw AppError.notFound('Target user not found.');
    }

    const existing = await this.conversationRepo.findDirectBetween(userId, targetUserId);
    if (existing) {
      return existing;
    }

    const created = await this.conversationRepo.create({
      type: 'DIRECT',
      createdById: userId,
      participants: [
        { userId, role: 'MEMBER' },
        { userId: targetUserId, role: 'MEMBER' },
      ],
    });

    await this.notifyMembers(created, 'conversation:created');
    return created;
  }

  async createGroup(creatorId: string, input: CreateGroupInput): Promise<ConversationDTO> {
    const uniqueIds = Array.from(new Set(input.participantIds.filter((id) => id !== creatorId)));
    if (uniqueIds.length === 0) {
      throw AppError.badRequest('A group chat requires at least one other participant.');
    }

    const foundUsers = await this.userRepo.findPublicByIds(uniqueIds);
    if (foundUsers.length !== uniqueIds.length) {
      throw AppError.badRequest('One or more selected participants do not exist.');
    }

    const creator = await this.userRepo.findById(creatorId);
    const created = await this.conversationRepo.create({
      type: 'GROUP',
      name: input.name.trim(),
      avatarUrl: input.avatarUrl ?? null,
      createdById: creatorId,
      participants: [
        { userId: creatorId, role: 'ADMIN' },
        ...uniqueIds.map((userId) => ({ userId, role: 'MEMBER' as const })),
      ],
    });

    await this.notifyMembers(created, 'conversation:created');
    await this.createSystemMessage(
      created.id,
      creatorId,
      `${creator?.displayName ?? 'Someone'} created the group "${created.name}".`,
    );

    return (await this.conversationRepo.findByIdForUser(created.id, creatorId)) ?? created;
  }

  async updateConversation(
    conversationId: string,
    userId: string,
    input: UpdateConversationInput,
  ): Promise<ConversationDTO> {
    const current = await this.conversationRepo.findByIdForUser(conversationId, userId);
    if (!current) {
      throw AppError.notFound('Conversation not found.');
    }

    if ((input.name !== undefined || input.avatarUrl !== undefined) && current.type === 'GROUP') {
      const role = await this.conversationRepo.getParticipantRole(conversationId, userId);
      if (role !== 'ADMIN') {
        throw AppError.forbidden('Only group admins can update group name or photo.');
      }
    }

    await this.conversationRepo.updateMetadata(conversationId, {
      ...(current.type === 'GROUP' && input.name !== undefined ? { name: input.name?.trim() || null } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(input.themeId !== undefined ? { themeId: input.themeId } : {}),
      ...(input.quickEmoji !== undefined ? { quickEmoji: input.quickEmoji } : {}),
    });

    const actor = await this.userRepo.findById(userId);
    if (current.type === 'GROUP' && input.name !== undefined && input.name !== current.name) {
      await this.createSystemMessage(
        conversationId,
        userId,
        `${actor?.displayName ?? 'Someone'} renamed the group to "${input.name?.trim() ?? ''}".`,
      );
    } else if (
      current.type === 'GROUP' &&
      input.avatarUrl !== undefined &&
      input.avatarUrl !== current.avatarUrl
    ) {
      await this.createSystemMessage(
        conversationId,
        userId,
        input.avatarUrl
          ? `${actor?.displayName ?? 'Someone'} updated the group photo.`
          : `${actor?.displayName ?? 'Someone'} removed the group photo.`,
      );
    } else if (input.themeId && input.themeId !== current.themeId) {
      await this.createSystemMessage(
        conversationId,
        userId,
        `${actor?.displayName ?? 'Someone'} changed the chat theme.`,
      );
    } else if (input.quickEmoji && input.quickEmoji !== current.quickEmoji) {
      await this.createSystemMessage(
        conversationId,
        userId,
        `${actor?.displayName ?? 'Someone'} set the quick emoji to ${input.quickEmoji}.`,
      );
    }

    const updated = await this.conversationRepo.findByIdForUser(conversationId, userId);
    if (!updated) {
      throw AppError.notFound('Conversation not found.');
    }
    await this.notifyMembers(updated, 'conversation:updated');
    return updated;
  }

  async updatePreferences(
    conversationId: string,
    userId: string,
    prefs: UpdateParticipantPrefsData,
  ): Promise<ConversationDTO> {
    const isMember = await this.conversationRepo.isParticipant(conversationId, userId);
    if (!isMember) {
      throw AppError.notFound('Conversation not found.');
    }
    await this.conversationRepo.updateParticipantPreferences(conversationId, userId, prefs);
    const updated = await this.conversationRepo.findByIdForUser(conversationId, userId);
    if (!updated) {
      throw AppError.notFound('Conversation not found.');
    }
    this.getEmitter?.()?.emitToUser(userId, 'conversation:updated', updated);
    return updated;
  }

  async setNickname(
    conversationId: string,
    actorId: string,
    targetUserId: string,
    nickname: string | null,
  ): Promise<ConversationDTO> {
    const current = await this.conversationRepo.findByIdForUser(conversationId, actorId);
    if (!current) {
      throw AppError.notFound('Conversation not found.');
    }
    const targetExists = current.participants.some((p) => p.userId === targetUserId);
    if (!targetExists) {
      throw AppError.notFound('Participant not found in this conversation.');
    }

    const normalized = nickname?.trim() ? nickname.trim() : null;
    await this.conversationRepo.updateParticipantNickname(conversationId, targetUserId, normalized);

    const actor = await this.userRepo.findById(actorId);
    const target = current.participants.find((p) => p.userId === targetUserId);
    await this.createSystemMessage(
      conversationId,
      actorId,
      normalized
        ? `${actor?.displayName ?? 'Someone'} set ${target?.user.displayName ?? 'a member'}'s nickname to "${normalized}".`
        : `${actor?.displayName ?? 'Someone'} cleared ${target?.user.displayName ?? 'a member'}'s nickname.`,
    );

    const updated = await this.conversationRepo.findByIdForUser(conversationId, actorId);
    if (!updated) {
      throw AppError.notFound('Conversation not found.');
    }
    await this.notifyMembers(updated, 'conversation:updated');
    return updated;
  }

  async addMembers(
    conversationId: string,
    actorId: string,
    userIds: string[],
  ): Promise<ConversationDTO> {
    const current = await this.conversationRepo.findByIdForUser(conversationId, actorId);
    if (!current) {
      throw AppError.notFound('Conversation not found.');
    }
    if (current.type !== 'GROUP') {
      throw AppError.badRequest('Cannot add members to a direct conversation.');
    }
    const role = await this.conversationRepo.getParticipantRole(conversationId, actorId);
    if (role !== 'ADMIN') {
      throw AppError.forbidden('Only group admins can add members.');
    }

    const existingIds = new Set(current.participants.map((p) => p.userId));
    const newIds = Array.from(new Set(userIds)).filter((id) => !existingIds.has(id));
    if (newIds.length === 0) {
      return current;
    }

    const newUsers = await this.userRepo.findPublicByIds(newIds);
    if (newUsers.length !== newIds.length) {
      throw AppError.badRequest('One or more users do not exist.');
    }

    await this.conversationRepo.addParticipants(conversationId, newIds);
    const emitter = this.getEmitter?.();
    for (const id of newIds) {
      emitter?.joinUserToConversation(id, conversationId);
    }

    const actor = await this.userRepo.findById(actorId);
    const names = newUsers.map((u) => u.displayName).join(', ');
    await this.createSystemMessage(
      conversationId,
      actorId,
      `${actor?.displayName ?? 'Someone'} added ${names} to the group.`,
    );

    const updated = await this.conversationRepo.findByIdForUser(conversationId, actorId);
    if (!updated) {
      throw AppError.notFound('Conversation not found.');
    }
    await this.notifyMembers(updated, 'conversation:updated');
    for (const id of newIds) {
      const view = await this.conversationRepo.findByIdForUser(conversationId, id);
      if (view) emitter?.emitToUser(id, 'conversation:created', view);
    }
    return updated;
  }

  async removeMember(
    conversationId: string,
    actorId: string,
    targetUserId: string,
  ): Promise<ConversationDTO | null> {
    const current = await this.conversationRepo.findByIdForUser(conversationId, actorId);
    if (!current) {
      throw AppError.notFound('Conversation not found.');
    }
    if (current.type !== 'GROUP') {
      throw AppError.badRequest('Cannot remove members from a direct conversation.');
    }

    const isSelf = actorId === targetUserId;
    if (!isSelf) {
      const role = await this.conversationRepo.getParticipantRole(conversationId, actorId);
      if (role !== 'ADMIN') {
        throw AppError.forbidden('Only group admins can remove other members.');
      }
    }

    const target = current.participants.find((p) => p.userId === targetUserId);
    if (!target) {
      throw AppError.notFound('Member not found in this group.');
    }

    await this.conversationRepo.removeParticipant(conversationId, targetUserId);
    this.getEmitter?.()?.leaveUserFromConversation(targetUserId, conversationId);

    const actor = await this.userRepo.findById(actorId);
    await this.createSystemMessage(
      conversationId,
      actorId,
      isSelf
        ? `${actor?.displayName ?? 'Someone'} left the group.`
        : `${actor?.displayName ?? 'Someone'} removed ${target.user.displayName} from the group.`,
    );

    const remainingMember = current.participants.find((p) => p.userId !== targetUserId);
    if (!remainingMember) {
      return null;
    }

    const updated = await this.conversationRepo.findByIdForUser(
      conversationId,
      remainingMember.userId,
    );
    if (updated) {
      await this.notifyMembers(updated, 'conversation:updated');
    }

    return isSelf ? null : updated;
  }

  async notifyDirectConversationUpdated(userAId: string, userBId: string): Promise<void> {
    const conv = await this.conversationRepo.findDirectBetween(userAId, userBId);
    if (conv) {
      await this.notifyMembers(conv, 'conversation:updated');
    }
    void this.emitConversationUpdateToMembers;
  }

  async notifyUserConversationsUpdated(userId: string): Promise<void> {
    const ids = await this.conversationRepo.listIdsForUser(userId);
    await Promise.all(
      ids.map(async (id) => {
        const conv = await this.conversationRepo.findByIdForUser(id, userId);
        if (conv) {
          await this.notifyMembers(conv, 'conversation:updated');
        }
      }),
    );
  }
}
