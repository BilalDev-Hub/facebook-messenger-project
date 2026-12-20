import type {
  ConversationDTO,
  DeleteMessageScope,
  MessageDTO,
  MessageType,
  ReactionDTO,
  ReceiptStatus,
  UploadedFileDTO,
} from './types.js';

export interface SocketAck<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface SendMessagePayload {
  conversationId: string;
  type?: MessageType;
  content?: string | null;
  replyToId?: string | null;
  attachments?: UploadedFileDTO[];
  clientTempId?: string;
}

export interface EditMessagePayload {
  messageId: string;
  content: string;
}

export interface DeleteMessagePayload {
  messageId: string;
  scope: DeleteMessageScope;
}

export interface ReactMessagePayload {
  messageId: string;
  emoji: string;
}

export interface TypingPayload {
  conversationId: string;
}

export interface ReceiptDeliveredPayload {
  conversationId: string;
  messageIds: string[];
}

export interface ReceiptSeenPayload {
  conversationId: string;
}

export interface PresenceUpdateEvent {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string;
}

export interface MessageDeletedEvent {
  conversationId: string;
  messageId: string;
  scope: DeleteMessageScope;
  deletedForAll: boolean;
}

export interface MessageReactionEvent {
  conversationId: string;
  messageId: string;
  userId: string;
  reaction: ReactionDTO | null;
  reactions: ReactionDTO[];
}

export interface TypingUpdateEvent {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface ReceiptUpdateEvent {
  conversationId: string;
  userId: string;
  status: ReceiptStatus;
  messageIds: string[];
  updatedAt: string;
}

export interface SocketErrorEvent {
  event: string;
  message: string;
}

export interface ClientToServerEvents {
  'conversation:join': (conversationId: string, ack?: (res: SocketAck) => void) => void;
  'message:send': (
    payload: SendMessagePayload,
    ack?: (res: SocketAck<{ message: MessageDTO; clientTempId?: string }>) => void,
  ) => void;
  'message:edit': (
    payload: EditMessagePayload,
    ack?: (res: SocketAck<{ message: MessageDTO }>) => void,
  ) => void;
  'message:delete': (payload: DeleteMessagePayload, ack?: (res: SocketAck) => void) => void;
  'message:react': (
    payload: ReactMessagePayload,
    ack?: (res: SocketAck<{ reactions: ReactionDTO[] }>) => void,
  ) => void;
  'typing:start': (payload: TypingPayload) => void;
  'typing:stop': (payload: TypingPayload) => void;
  'receipt:delivered': (payload: ReceiptDeliveredPayload) => void;
  'receipt:seen': (payload: ReceiptSeenPayload) => void;
}

export interface ServerToClientEvents {
  'presence:update': (event: PresenceUpdateEvent) => void;
  'conversation:created': (conversation: ConversationDTO) => void;
  'conversation:updated': (conversation: ConversationDTO) => void;
  'message:new': (message: MessageDTO) => void;
  'message:updated': (message: MessageDTO) => void;
  'message:deleted': (event: MessageDeletedEvent) => void;
  'message:reaction': (event: MessageReactionEvent) => void;
  'typing:update': (event: TypingUpdateEvent) => void;
  'receipt:update': (event: ReceiptUpdateEvent) => void;
  'error:event': (event: SocketErrorEvent) => void;
}
