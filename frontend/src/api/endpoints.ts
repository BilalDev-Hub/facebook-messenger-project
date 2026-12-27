import type {
  AuthResponseDTO,
  ChatThemeId,
  ConversationDTO,
  DeleteMessageScope,
  MessageDTO,
  MessageType,
  PaginatedMessagesResponse,
  PublicUserDTO,
  ReactionDTO,
  UploadedFileDTO,
  UserDTO,
} from '@messenger/shared';
import { apiRequest } from './client';

export const authApi = {
  register: (payload: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }) => apiRequest<AuthResponseDTO>('/auth/register', { method: 'POST', body: payload, skipAuth: true }),

  login: (payload: { identifier: string; password: string }) =>
    apiRequest<AuthResponseDTO>('/auth/login', { method: 'POST', body: payload, skipAuth: true }),

  refresh: () => apiRequest<AuthResponseDTO>('/auth/refresh', { method: 'POST', skipAuth: true }),

  logout: () => apiRequest<void>('/auth/logout', { method: 'POST', skipAuth: true }),

  me: () => apiRequest<{ user: UserDTO }>('/auth/me'),
};

export const userApi = {
  search: (q: string) =>
    apiRequest<{ users: PublicUserDTO[] }>(`/users/search?q=${encodeURIComponent(q)}`),

  active: () => apiRequest<{ users: PublicUserDTO[] }>('/users/active'),

  findByUsername: (username: string) =>
    apiRequest<{ user: PublicUserDTO }>(
      `/users/by-username/${encodeURIComponent(username.trim().replace(/^@/, ''))}`,
    ),

  updateMe: (payload: {
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    showActiveStatus?: boolean;
  }) => apiRequest<{ user: UserDTO }>('/users/me', { method: 'PATCH', body: payload }),

  listBlocked: () => apiRequest<{ users: PublicUserDTO[] }>('/users/blocked'),

  block: (userId: string) => apiRequest<void>(`/users/${userId}/block`, { method: 'POST' }),

  unblock: (userId: string) => apiRequest<void>(`/users/${userId}/block`, { method: 'DELETE' }),
};

export const conversationApi = {
  list: (archived = false) =>
    apiRequest<{ conversations: ConversationDTO[] }>(`/conversations?archived=${archived}`),

  getById: (id: string) => apiRequest<{ conversation: ConversationDTO }>(`/conversations/${id}`),

  getOrCreateDirect: (targetUserId: string) =>
    apiRequest<{ conversation: ConversationDTO }>('/conversations/direct', {
      method: 'POST',
      body: { targetUserId },
    }),

  createGroup: (payload: { name: string; participantIds: string[] }) =>
    apiRequest<{ conversation: ConversationDTO }>('/conversations/group', {
      method: 'POST',
      body: payload,
    }),

  update: (
    id: string,
    payload: {
      name?: string | null;
      avatarUrl?: string | null;
      themeId?: ChatThemeId;
      quickEmoji?: string;
    },
  ) =>
    apiRequest<{ conversation: ConversationDTO }>(`/conversations/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  updatePreferences: (
    id: string,
    payload: { isMuted?: boolean; isArchived?: boolean; isPinned?: boolean },
  ) =>
    apiRequest<{ conversation: ConversationDTO }>(`/conversations/${id}/preferences`, {
      method: 'PATCH',
      body: payload,
    }),

  setNickname: (conversationId: string, targetUserId: string, nickname: string | null) =>
    apiRequest<{ conversation: ConversationDTO }>(
      `/conversations/${conversationId}/nicknames/${targetUserId}`,
      { method: 'PUT', body: { nickname } },
    ),

  addMembers: (conversationId: string, userIds: string[]) =>
    apiRequest<{ conversation: ConversationDTO }>(`/conversations/${conversationId}/members`, {
      method: 'POST',
      body: { userIds },
    }),

  removeMember: (conversationId: string, targetUserId: string) =>
    apiRequest<{ conversation: ConversationDTO | null }>(
      `/conversations/${conversationId}/members/${targetUserId}`,
      { method: 'DELETE' },
    ),

  listMessages: (
    conversationId: string,
    params: { limit?: number; cursor?: string; q?: string; mediaOnly?: boolean } = {},
  ) => {
    const qs = new URLSearchParams();
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.cursor) qs.set('cursor', params.cursor);
    if (params.q) qs.set('q', params.q);
    if (params.mediaOnly) qs.set('mediaOnly', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedMessagesResponse>(`/conversations/${conversationId}/messages${suffix}`);
  },

  sendMessage: (
    conversationId: string,
    payload: {
      type?: MessageType;
      content?: string | null;
      replyToId?: string | null;
      attachments?: UploadedFileDTO[];
    },
  ) =>
    apiRequest<{ message: MessageDTO }>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: payload,
    }),

  markRead: (conversationId: string) =>
    apiRequest<{ messageIds: string[] }>(`/conversations/${conversationId}/read`, {
      method: 'POST',
    }),
};

export const messageApi = {
  edit: (messageId: string, content: string) =>
    apiRequest<{ message: MessageDTO }>(`/messages/${messageId}`, {
      method: 'PATCH',
      body: { content },
    }),

  delete: (messageId: string, scope: DeleteMessageScope) =>
    apiRequest<{ conversationId: string; deletedForAll: boolean }>(`/messages/${messageId}`, {
      method: 'DELETE',
      body: { scope },
    }),

  react: (messageId: string, emoji: string) =>
    apiRequest<{ conversationId: string; reaction: ReactionDTO | null; reactions: ReactionDTO[] }>(
      `/messages/${messageId}/reactions`,
      { method: 'POST', body: { emoji } },
    ),

  forward: (messageId: string, targetConversationIds: string[]) =>
    apiRequest<{ messages: MessageDTO[] }>(`/messages/${messageId}/forward`, {
      method: 'POST',
      body: { targetConversationIds },
    }),
};

export const uploadApi = {
  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<{ file: UploadedFileDTO }>('/uploads', {
      method: 'POST',
      body: formData,
    });
  },
};
