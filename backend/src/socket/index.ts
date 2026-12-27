import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@messenger/shared';
import { createCorsOriginHandler } from '../config/cors.js';
import type { IConversationRepository, RealtimeEmitter } from '../repositories/interfaces.js';
import type { MessageService } from '../services/message.service.js';
import type { PresenceService } from '../services/presence.service.js';
import { socketAuthMiddleware, type SocketData } from './auth.handshake.js';
import { registerConversationHandlers } from './handlers/conversation.handler.js';
import { registerMessageHandlers } from './handlers/message.handler.js';
import { registerPresenceHandlers, type TypedIO } from './handlers/presence.handler.js';

export interface SocketServerDeps {
  conversationRepo: IConversationRepository;
  messageService: MessageService;
  presenceService: PresenceService;
}

export function createSocketServer(
  httpServer: HttpServer,
  deps: SocketServerDeps,
): { io: TypedIO; emitter: RealtimeEmitter } {
  const io: TypedIO = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(httpServer, {
    cors: {
      origin: createCorsOriginHandler(),
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.use(socketAuthMiddleware);

  const emitter: RealtimeEmitter = {
    emitToConversation(conversationId, event, ...args) {
      io.to(`conv:${conversationId}`).emit(event, ...args);
    },
    emitToUser(userId, event, ...args) {
      io.to(`user:${userId}`).emit(event, ...args);
    },
    emitGlobal(event, ...args) {
      io.emit(event, ...args);
    },
    joinUserToConversation(userId, conversationId) {
      io.in(`user:${userId}`).socketsJoin(`conv:${conversationId}`);
    },
    leaveUserFromConversation(userId, conversationId) {
      io.in(`user:${userId}`).socketsLeave(`conv:${conversationId}`);
    },
  };

  io.on('connection', async (socket) => {
    const userId = socket.data.userId;

    // Register event handlers synchronously so events emitted immediately on connect are never dropped
    registerConversationHandlers(socket, deps.conversationRepo);
    registerMessageHandlers(socket, deps.messageService);

    await socket.join(`user:${userId}`);

    try {
      const conversationIds = await deps.conversationRepo.listIdsForUser(userId);
      await Promise.all(conversationIds.map((id) => socket.join(`conv:${id}`)));
    } catch {
      // Allow connection to proceed even if initial room join fails
    }

    await registerPresenceHandlers(io, socket, deps.presenceService);
  });

  return { io, emitter };
}
