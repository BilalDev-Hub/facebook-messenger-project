import type {
  Attachment,
  Message,
  MessageReceipt,
  Participant,
  Reaction,
  User,
} from '@prisma/client';
import type {
  AttachmentDTO,
  MessageDTO,
  MessageType,
  ParticipantDTO,
  ParticipantRole,
  PublicUserDTO,
  ReactionDTO,
  ReceiptDTO,
  ReceiptStatus,
  ReplySnippetDTO,
  UserDTO,
} from '@messenger/shared';

export type MessageWithRelations = Message & {
  sender: User;
  replyTo: (Message & { sender: User }) | null;
  attachments: Attachment[];
  reactions: Reaction[];
  receipts: MessageReceipt[];
};

export type ParticipantWithUser = Participant & { user: User };

export function parseDeletedUserIds(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function mapPublicUser(user: User): PublicUserDTO {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    isOnline: user.showActiveStatus ? user.isOnline : false,
    lastSeenAt: user.lastSeenAt.toISOString(),
  };
}

export function mapUserDTO(user: User): UserDTO {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    showActiveStatus: user.showActiveStatus,
    isOnline: user.isOnline,
    lastSeenAt: user.lastSeenAt.toISOString(),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function mapAttachment(att: Attachment): AttachmentDTO {
  return {
    id: att.id,
    messageId: att.messageId,
    url: att.url,
    fileName: att.fileName,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    createdAt: att.createdAt.toISOString(),
  };
}

export function mapReaction(reaction: Reaction): ReactionDTO {
  return {
    id: reaction.id,
    messageId: reaction.messageId,
    userId: reaction.userId,
    emoji: reaction.emoji,
    createdAt: reaction.createdAt.toISOString(),
  };
}

export function mapReceipt(receipt: MessageReceipt): ReceiptDTO {
  return {
    id: receipt.id,
    messageId: receipt.messageId,
    userId: receipt.userId,
    status: receipt.status as ReceiptStatus,
    updatedAt: receipt.updatedAt.toISOString(),
  };
}

export function mapMessage(msg: MessageWithRelations): MessageDTO {
  let replyTo: ReplySnippetDTO | null = null;
  if (msg.replyTo) {
    replyTo = {
      id: msg.replyTo.id,
      senderId: msg.replyTo.senderId,
      senderName: msg.replyTo.sender.displayName,
      type: msg.replyTo.type as MessageType,
      content: msg.replyTo.deletedForAll ? null : msg.replyTo.content,
      deletedForAll: msg.replyTo.deletedForAll,
    };
  }

  return {
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    sender: mapPublicUser(msg.sender),
    type: msg.type as MessageType,
    content: msg.deletedForAll ? null : msg.content,
    replyToId: msg.replyToId,
    replyTo,
    isEdited: msg.isEdited,
    editedAt: msg.editedAt ? msg.editedAt.toISOString() : null,
    isForwarded: msg.isForwarded,
    deletedForAll: msg.deletedForAll,
    attachments: msg.deletedForAll ? [] : msg.attachments.map(mapAttachment),
    reactions: msg.deletedForAll ? [] : msg.reactions.map(mapReaction),
    receipts: msg.receipts.map(mapReceipt),
    createdAt: msg.createdAt.toISOString(),
    updatedAt: msg.updatedAt.toISOString(),
  };
}

export function mapParticipant(p: ParticipantWithUser): ParticipantDTO {
  return {
    id: p.id,
    conversationId: p.conversationId,
    userId: p.userId,
    role: p.role as ParticipantRole,
    nickname: p.nickname,
    isMuted: p.isMuted,
    isArchived: p.isArchived,
    isPinned: p.isPinned,
    joinedAt: p.joinedAt.toISOString(),
    lastReadAt: p.lastReadAt ? p.lastReadAt.toISOString() : null,
    user: mapPublicUser(p.user),
  };
}
