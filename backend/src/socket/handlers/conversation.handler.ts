import type { IConversationRepository } from '../../repositories/interfaces.js';
import { typingSocketSchema } from '../../validators/message.validator.js';
import type { TypedSocket } from './presence.handler.js';

export function registerConversationHandlers(
  socket: TypedSocket,
  conversationRepo: IConversationRepository,
): void {
  const userId = socket.data.userId;

  socket.on('conversation:join', async (conversationId, ack) => {
    try {
      if (typeof conversationId !== 'string' || !conversationId) {
        ack?.({ ok: false, error: 'Invalid conversation ID.' });
        return;
      }
      const isMember = await conversationRepo.isParticipant(conversationId, userId);
      if (!isMember) {
        ack?.({ ok: false, error: 'You are not a member of this conversation.' });
        return;
      }
      await socket.join(`conv:${conversationId}`);
      ack?.({ ok: true });
    } catch {
      ack?.({ ok: false, error: 'Failed to join conversation.' });
    }
  });

  socket.on('typing:start', (payload) => {
    const parsed = typingSocketSchema.safeParse(payload);
    if (!parsed.success) return;
    socket.to(`conv:${parsed.data.conversationId}`).emit('typing:update', {
      conversationId: parsed.data.conversationId,
      userId,
      isTyping: true,
    });
  });

  socket.on('typing:stop', (payload) => {
    const parsed = typingSocketSchema.safeParse(payload);
    if (!parsed.success) return;
    socket.to(`conv:${parsed.data.conversationId}`).emit('typing:update', {
      conversationId: parsed.data.conversationId,
      userId,
      isTyping: false,
    });
  });
}
