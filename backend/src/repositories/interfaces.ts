import type {
  ChatThemeId,
  ConversationDTO,
  ConversationType,
  MessageDTO,
  MessageType,
  ParticipantRole,
  PublicUserDTO,
  ReactionDTO,
  ReceiptDTO,
  ReceiptStatus,
  UploadedFileDTO,
  UserDTO,
} from '@messenger/shared';

export interface UserRecord extends UserDTO {
  passwordHash: string;
}

export interface CreateUserData {
  email: string;
  username: string;
  passwordHash: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface UpdateUserData {
  displayName?: string;
  avatarUrl?: string | null;
  bio?: string | null;
  showActiveStatus?: boolean;
}

export interface IUserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByUsername(username: string): Promise<UserRecord | null>;
  findByEmailOrUsername(identifier: string): Promise<UserRecord | null>;
  create(data: CreateUserData): Promise<UserRecord>;
  updateProfile(id: string, data: UpdateUserData): Promise<UserRecord>;
  updatePresence(id: string, isOnline: boolean, lastSeenAt: Date): Promise<UserRecord>;
  searchUsers(query: string, excludeUserId: string, limit?: number): Promise<PublicUserDTO[]>;
  listActiveUsers(excludeUserId: string, limit?: number): Promise<PublicUserDTO[]>;
  findPublicByIds(ids: string[]): Promise<PublicUserDTO[]>;
}

export interface RefreshTokenRecord {
  id: string;
  tokenHash: string;
  userId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export interface IRefreshTokenRepository {
  create(data: { tokenHash: string; userId: string; expiresAt: Date }): Promise<RefreshTokenRecord>;
  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeByHash(tokenHash: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
}

export interface CreateConversationData {
  type: ConversationType;
  name?: string | null;
  avatarUrl?: string | null;
  createdById?: string | null;
  participants: Array<{ userId: string; role: ParticipantRole }>;
}

export interface UpdateConversationData {
  name?: string | null;
  avatarUrl?: string | null;
  themeId?: ChatThemeId;
  quickEmoji?: string;
}

export interface UpdateParticipantPrefsData {
  isMuted?: boolean;
  isArchived?: boolean;
  isPinned?: boolean;
}

export interface IConversationRepository {
  findByIdForUser(conversationId: string, userId: string): Promise<ConversationDTO | null>;
  findDirectBetween(userAId: string, userBId: string): Promise<ConversationDTO | null>;
  listForUser(userId: string, archived?: boolean): Promise<ConversationDTO[]>;
  listIdsForUser(userId: string): Promise<string[]>;
  create(data: CreateConversationData): Promise<ConversationDTO>;
  updateMetadata(conversationId: string, data: UpdateConversationData): Promise<void>;
  updateParticipantPreferences(
    conversationId: string,
    userId: string,
    data: UpdateParticipantPrefsData,
  ): Promise<void>;
  updateParticipantNickname(
    conversationId: string,
    targetUserId: string,
    nickname: string | null,
  ): Promise<void>;
  addParticipants(conversationId: string, userIds: string[]): Promise<void>;
  removeParticipant(conversationId: string, userId: string): Promise<void>;
  isParticipant(conversationId: string, userId: string): Promise<boolean>;
  getParticipantRole(conversationId: string, userId: string): Promise<ParticipantRole | null>;
  touchLastMessageAt(conversationId: string, timestamp: Date): Promise<void>;
  updateLastReadAt(conversationId: string, userId: string, timestamp: Date): Promise<void>;
}

export interface CreateMessageData {
  conversationId: string;
  senderId: string;
  type: MessageType;
  content: string | null;
  replyToId?: string | null;
  isForwarded?: boolean;
  attachments?: UploadedFileDTO[];
}

export interface ListMessagesOptions {
  conversationId: string;
  viewerUserId: string;
  limit: number;
  cursor?: string;
  query?: string;
  mediaOnly?: boolean;
}

export interface MessageMetaRecord {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  deletedForAll: boolean;
  deletedForUserIds: string[];
}

export interface IMessageRepository {
  findById(messageId: string, viewerUserId: string): Promise<MessageDTO | null>;
  findMetaById(messageId: string): Promise<MessageMetaRecord | null>;
  list(options: ListMessagesOptions): Promise<{ messages: MessageDTO[]; nextCursor: string | null; hasMore: boolean }>;
  create(data: CreateMessageData): Promise<MessageDTO>;
  updateContent(messageId: string, content: string): Promise<MessageDTO>;
  markDeletedForAll(messageId: string): Promise<MessageDTO>;
  addDeletedForUser(messageId: string, userId: string): Promise<void>;
  toggleReaction(
    messageId: string,
    userId: string,
    emoji: string,
  ): Promise<{ reaction: ReactionDTO | null; reactions: ReactionDTO[] }>;
  upsertReceipts(
    messageIds: string[],
    userId: string,
    status: ReceiptStatus,
  ): Promise<ReceiptDTO[]>;
  findUnreadMessageIds(conversationId: string, userId: string): Promise<string[]>;
}

export interface IBlockRepository {
  isBlocked(blockerId: string, blockedId: string): Promise<boolean>;
  getBlockStatus(
    userAId: string,
    userBId: string,
  ): Promise<{ isBlockedByA: boolean; isBlockedByB: boolean }>;
  block(blockerId: string, blockedId: string): Promise<void>;
  unblock(blockerId: string, blockedId: string): Promise<void>;
  listBlockedUsers(blockerId: string): Promise<PublicUserDTO[]>;
}

export interface StoredFileRecord {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  data: Uint8Array;
  createdAt: Date;
}

export interface IFileRepository {
  save(data: {
    filename: string;
    mimeType: string;
    sizeBytes: number;
    data: Uint8Array;
  }): Promise<{ filename: string; mimeType: string; sizeBytes: number }>;
  findByFilename(filename: string): Promise<StoredFileRecord | null>;
}

export interface RealtimeEmitter {
  emitToConversation<E extends keyof import('@messenger/shared').ServerToClientEvents>(
    conversationId: string,
    event: E,
    ...args: Parameters<import('@messenger/shared').ServerToClientEvents[E]>
  ): void;
  emitToUser<E extends keyof import('@messenger/shared').ServerToClientEvents>(
    userId: string,
    event: E,
    ...args: Parameters<import('@messenger/shared').ServerToClientEvents[E]>
  ): void;
  emitGlobal<E extends keyof import('@messenger/shared').ServerToClientEvents>(
    event: E,
    ...args: Parameters<import('@messenger/shared').ServerToClientEvents[E]>
  ): void;
  joinUserToConversation(userId: string, conversationId: string): void;
  leaveUserFromConversation(userId: string, conversationId: string): void;
}
