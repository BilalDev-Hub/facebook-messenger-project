import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@messenger/shared';

export type MessengerSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socketInstance: MessengerSocket | null = null;

export function getSocket(): MessengerSocket | null {
  return socketInstance;
}

export function connectSocket(accessToken: string): MessengerSocket {
  if (socketInstance) {
    socketInstance.auth = { token: accessToken };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io({
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
  });

  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
}
