import type { Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt.js';

export interface SocketData {
  userId: string;
  email: string;
}

export function socketAuthMiddleware(socket: Socket, next: (err?: Error) => void): void {
  const authToken =
    typeof socket.handshake.auth?.token === 'string'
      ? socket.handshake.auth.token
      : typeof socket.handshake.headers.authorization === 'string' &&
          socket.handshake.headers.authorization.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.slice('Bearer '.length).trim()
        : '';

  if (!authToken) {
    next(new Error('UNAUTHORIZED: Missing authentication token.'));
    return;
  }

  try {
    const payload = verifyAccessToken(authToken);
    socket.data.userId = payload.sub;
    socket.data.email = payload.email;
    next();
  } catch {
    next(new Error('UNAUTHORIZED: Invalid or expired token.'));
  }
}
