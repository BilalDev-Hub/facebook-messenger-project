import type { MessageService } from '../../services/message.service.js';
import {
  deleteMessageSocketSchema,
  editMessageSocketSchema,
  reactMessageSocketSchema,
  receiptDeliveredSocketSchema,
  receiptSeenSocketSchema,
  sendMessageSocketSchema,
} from '../../validators/message.validator.js';
import type { TypedSocket } from './presence.handler.js';

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected socket error.';
}

export function registerMessageHandlers(
  socket: TypedSocket,
  messageService: MessageService,
): void {
  const userId = socket.data.userId;

  socket.on('message:send', async (payload, ack) => {
    const parsed = sendMessageSocketSchema.safeParse(payload);
    if (!parsed.success) {
      const error = parsed.error.issues[0]?.message ?? 'Invalid message payload.';
      ack?.({ ok: false, error });
      socket.emit('error:event', { event: 'message:send', message: error });
      return;
    }

    try {
      const message = await messageService.sendMessage(userId, {
        conversationId: parsed.data.conversationId,
        type: parsed.data.type,
        content: parsed.data.content,
        replyToId: parsed.data.replyToId,
        attachments: parsed.data.attachments,
      });
      ack?.({
        ok: true,
        data: { message, clientTempId: parsed.data.clientTempId },
      });
    } catch (err) {
      const message = getErrorMessage(err);
      ack?.({ ok: false, error: message });
      socket.emit('error:event', { event: 'message:send', message });
    }
  });

  socket.on('message:edit', async (payload, ack) => {
    const parsed = editMessageSocketSchema.safeParse(payload);
    if (!parsed.success) {
      ack?.({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid edit payload.' });
      return;
    }

    try {
      const message = await messageService.editMessage(
        userId,
        parsed.data.messageId,
        parsed.data.content,
      );
      ack?.({ ok: true, data: { message } });
    } catch (err) {
      ack?.({ ok: false, error: getErrorMessage(err) });
    }
  });

  socket.on('message:delete', async (payload, ack) => {
    const parsed = deleteMessageSocketSchema.safeParse(payload);
    if (!parsed.success) {
      ack?.({ ok: false, error: 'Invalid delete payload.' });
      return;
    }

    try {
      await messageService.deleteMessage(userId, parsed.data.messageId, parsed.data.scope);
      ack?.({ ok: true });
    } catch (err) {
      ack?.({ ok: false, error: getErrorMessage(err) });
    }
  });

  socket.on('message:react', async (payload, ack) => {
    const parsed = reactMessageSocketSchema.safeParse(payload);
    if (!parsed.success) {
      ack?.({ ok: false, error: 'Invalid reaction payload.' });
      return;
    }

    try {
      const { reactions } = await messageService.toggleReaction(
        userId,
        parsed.data.messageId,
        parsed.data.emoji,
      );
      ack?.({ ok: true, data: { reactions } });
    } catch (err) {
      ack?.({ ok: false, error: getErrorMessage(err) });
    }
  });

  socket.on('receipt:delivered', async (payload) => {
    const parsed = receiptDeliveredSocketSchema.safeParse(payload);
    if (!parsed.success) return;
    try {
      await messageService.markDelivered(
        userId,
        parsed.data.conversationId,
        parsed.data.messageIds,
      );
    } catch {
      // Ignore silent receipt errors
    }
  });

  socket.on('receipt:seen', async (payload) => {
    const parsed = receiptSeenSocketSchema.safeParse(payload);
    if (!parsed.success) return;
    try {
      await messageService.markConversationSeen(userId, parsed.data.conversationId);
    } catch {
      // Ignore silent receipt errors
    }
  });
}
