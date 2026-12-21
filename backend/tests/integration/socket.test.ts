import http from 'http';
import type { AddressInfo } from 'net';
import request from 'supertest';
import { io as ioClient, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import type { ClientToServerEvents, MessageDTO, ServerToClientEvents } from '@messenger/shared';
import { createApp } from '../../src/app.js';
import { createSocketServer } from '../../src/socket/index.js';
import { resetTestDatabase, setupTestDatabase, teardownTestDatabase } from '../helpers/testDb.js';

type TestClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function connectSocket(port: number, token: string): Promise<TestClientSocket> {
  return new Promise((resolve, reject) => {
    const socket: TestClientSocket = ioClient(`http://127.0.0.1:${port}`, {
      auth: { token },
      transports: ['websocket'],
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

describe('Socket.IO Real-Time Integration Tests', () => {
  let prisma: PrismaClient;
  let httpServer: http.Server;
  let ioServer: ReturnType<typeof createSocketServer>['io'];
  let app: ReturnType<typeof createApp>['app'];
  let port: number;

  beforeAll(async () => {
    prisma = setupTestDatabase();
    const ctx = createApp(prisma);
    app = ctx.app;
    httpServer = http.createServer(app);
    const created = createSocketServer(httpServer, {
      conversationRepo: ctx.repositories.conversationRepo,
      messageService: ctx.services.messageService,
      presenceService: ctx.services.presenceService,
    });
    ioServer = created.io;
    ctx.setRealtimeEmitter(created.emitter);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        port = (httpServer.address() as AddressInfo).port;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    ioServer.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await teardownTestDatabase();
  });

  it('delivers messages, typing indicators, reactions, and seen receipts in real time', async () => {
    const aliReg = await request(app).post('/api/auth/register').send({
      email: 'sock1@t.com',
      username: 'sock_ali',
      displayName: 'Sock Ali',
      password: 'Password123!',
    });
    const saraReg = await request(app).post('/api/auth/register').send({
      email: 'sock2@t.com',
      username: 'sock_sara',
      displayName: 'Sock Sara',
      password: 'Password123!',
    });

    const convRes = await request(app)
      .post('/api/conversations/direct')
      .set('Authorization', `Bearer ${aliReg.body.accessToken}`)
      .send({ targetUserId: saraReg.body.user.id });
    const convId = convRes.body.conversation.id as string;

    const aliSock = await connectSocket(port, aliReg.body.accessToken as string);
    const saraSock = await connectSocket(port, saraReg.body.accessToken as string);

    try {
      await Promise.all([
        new Promise<void>((resolve, reject) => {
          aliSock.emit('conversation:join', convId, (res) =>
            res.ok ? resolve() : reject(new Error(res.error)),
          );
        }),
        new Promise<void>((resolve, reject) => {
          saraSock.emit('conversation:join', convId, (res) =>
            res.ok ? resolve() : reject(new Error(res.error)),
          );
        }),
      ]);

      // Typing indicator
      const typingPromise = new Promise<{ userId: string; isTyping: boolean }>((resolve) => {
        saraSock.once('typing:update', (evt) => resolve(evt));
      });
      aliSock.emit('typing:start', { conversationId: convId });
      const typingEvt = await typingPromise;
      expect(typingEvt.userId).toBe(aliReg.body.user.id);
      expect(typingEvt.isTyping).toBe(true);

      // Message delivery
      const msgPromise = new Promise<MessageDTO>((resolve) => {
        saraSock.once('message:new', (msg) => resolve(msg));
      });
      aliSock.emit('message:send', {
        conversationId: convId,
        content: 'Real-time hello!',
      });
      const received = await msgPromise;
      expect(received.content).toBe('Real-time hello!');

      // Reaction
      const reactionPromise = new Promise<string>((resolve) => {
        aliSock.once('message:reaction', (evt) => resolve(evt.reactions[0]?.emoji ?? ''));
      });
      saraSock.emit('message:react', { messageId: received.id, emoji: '❤️' });
      expect(await reactionPromise).toBe('❤️');

      // Seen receipt
      const seenPromise = new Promise<string>((resolve) => {
        aliSock.once('receipt:update', (evt) => resolve(evt.status));
      });
      saraSock.emit('receipt:seen', { conversationId: convId });
      expect(await seenPromise).toBe('SEEN');
    } finally {
      aliSock.disconnect();
      saraSock.disconnect();
    }
  });
});
