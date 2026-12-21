export type ConversationType = 'DIRECT' | 'GROUP';
export type ParticipantRole = 'ADMIN' | 'MEMBER';
export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'AUDIO' | 'SYSTEM';
export type ReceiptStatus = 'DELIVERED' | 'SEEN';
export type ChatThemeId = 'classic' | 'berry' | 'sunset' | 'forest' | 'ocean' | 'lavender';
export type DeleteMessageScope = 'me' | 'everyone';

export interface PublicUserDTO {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  isOnline: boolean;
  lastSeenAt: string;
}

export interface UserDTO extends PublicUserDTO {
  email: string;
  showActiveStatus: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponseDTO {
  accessToken: string;
  user: UserDTO;
}

export interface AttachmentDTO {
  id: string;
  messageId: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ReactionDTO {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  createdAt: string;
}

export interface ReceiptDTO {
  id: string;
  messageId: string;
  userId: string;
  status: ReceiptStatus;
  updatedAt: string;
}

export interface ReplySnippetDTO {
  id: string;
  senderId: string;
  senderName: string;
  type: MessageType;
  content: string | null;
  deletedForAll: boolean;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  sender: PublicUserDTO;
  type: MessageType;
  content: string | null;
  replyToId: string | null;
  replyTo: ReplySnippetDTO | null;
  isEdited: boolean;
  editedAt: string | null;
  isForwarded: boolean;
  deletedForAll: boolean;
  attachments: AttachmentDTO[];
  reactions: ReactionDTO[];
  receipts: ReceiptDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface ParticipantDTO {
  id: string;
  conversationId: string;
  userId: string;
  role: ParticipantRole;
  nickname: string | null;
  isMuted: boolean;
  isArchived: boolean;
  isPinned: boolean;
  joinedAt: string;
  lastReadAt: string | null;
  user: PublicUserDTO;
}

export interface ConversationDTO {
  id: string;
  type: ConversationType;
  name: string | null;
  avatarUrl: string | null;
  themeId: ChatThemeId;
  quickEmoji: string;
  createdById: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  participants: ParticipantDTO[];
  lastMessage: MessageDTO | null;
  unreadCount: number;
  isBlockedByMe: boolean;
  isBlockingMe: boolean;
}

export interface PaginatedMessagesResponse {
  messages: MessageDTO[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface UploadedFileDTO {
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
