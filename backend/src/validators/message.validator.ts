import { z } from 'zod';

const attachmentSchema = z.object({
  url: z.string().min(1).max(500),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(150),
  sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});

export const messageIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: z.string().min(1).optional(),
  q: z.string().trim().max(200).optional(),
  mediaOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const sendMessageBodySchema = z.object({
  type: z.enum(['TEXT', 'IMAGE', 'FILE', 'AUDIO']).optional(),
  content: z.string().max(4000).nullable().optional(),
  replyToId: z.string().min(1).nullable().optional(),
  attachments: z.array(attachmentSchema).max(10).optional(),
});

export const sendMessageSocketSchema = sendMessageBodySchema.extend({
  conversationId: z.string().min(1),
  clientTempId: z.string().max(100).optional(),
});

export const editMessageBodySchema = z.object({
  content: z.string().trim().min(1, 'Message content cannot be empty.').max(4000),
});

export const editMessageSocketSchema = editMessageBodySchema.extend({
  messageId: z.string().min(1),
});

export const deleteMessageBodySchema = z.object({
  scope: z.enum(['me', 'everyone']).default('me'),
});

export const deleteMessageSocketSchema = z.object({
  messageId: z.string().min(1),
  scope: z.enum(['me', 'everyone']),
});

export const reactMessageBodySchema = z.object({
  emoji: z.string().trim().min(1).max(16),
});

export const reactMessageSocketSchema = reactMessageBodySchema.extend({
  messageId: z.string().min(1),
});

export const typingSocketSchema = z.object({
  conversationId: z.string().min(1),
});

export const receiptDeliveredSocketSchema = z.object({
  conversationId: z.string().min(1),
  messageIds: z.array(z.string().min(1)).min(1).max(200),
});

export const forwardMessageBodySchema = z.object({
  targetConversationIds: z.array(z.string().min(1)).min(1).max(20),
});

export const receiptSeenSocketSchema = z.object({
  conversationId: z.string().min(1),
});
