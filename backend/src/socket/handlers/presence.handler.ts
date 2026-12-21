import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@messenger/shared';
import type { PresenceService } from '../../services/presence.service.js';
import type { SocketData } from '../auth.handshake.js';

export type TypedIO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export async function registerPresenceHandlers(
  io: TypedIO,
  socket: TypedSocket,
  presenceService: PresenceService,
): Promise<void> {
  const userId = socket.data.userId;

  const connectedEvent = await presenceService.userConnected(userId, socket.id);
  if (connectedEvent) {
    io.emit('presence:update', connectedEvent);
  }

  socket.on('disconnect', () => {
    void presenceService.userDisconnected(userId, socket.id).then((disconnectedEvent) => {
      if (disconnectedEvent) {
        io.emit('presence:update', disconnectedEvent);
      }
    });
  });
}
