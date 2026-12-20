import { z } from 'zod';

const chatThemeIds = ['classic', 'berry', 'sunset', 'forest', 'ocean', 'lavender'] as const;

export const conversationIdParamSchema = z.object({
  id: z.string().min(1),
});

export const conversationMemberParamsSchema = z.object({
  id: z.string().min(1),
  targetUserId: z.string().min(1),
});

export const listConversationsQuerySchema = z.object({
  archived: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const createDirectSchema = z.object({
  targetUserId: z.string().min(1, 'targetUserId is required.'),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(1, 'Group name is required.').max(60),
  participantIds: z.array(z.string().min(1)).min(1, 'Select at least one member.').max(50),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
});

export const updateConversationSchema = z.object({
  name: z.string().trim().min(1).max(60).nullable().optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  themeId: z.enum(chatThemeIds).optional(),
  quickEmoji: z.string().trim().min(1).max(16).optional(),
});

export const updatePreferencesSchema = z.object({
  isMuted: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  isPinned: z.boolean().optional(),
});

export const setNicknameSchema = z.object({
  nickname: z.string().trim().max(40).nullable(),
});

export const addMembersSchema = z.object({
  userIds: z.array(z.string().min(1)).min(1).max(50),
});
