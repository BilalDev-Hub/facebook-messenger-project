import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { disconnectPrisma, getPrismaClient } from './config/prisma.js';
import { createSocketServer } from './socket/index.js';

async function bootstrap(): Promise<void> {
  const prisma = getPrismaClient();
  const context = createApp(prisma);
  const httpServer = http.createServer(context.app);

  const { io, emitter } = createSocketServer(httpServer, {
    conversationRepo: context.repositories.conversationRepo,
    messageService: context.services.messageService,
    presenceService: context.services.presenceService,
  });

  context.setRealtimeEmitter(emitter);

  httpServer.listen(env.PORT, () => {
    console.log(`[Messenger Server] Running on http://localhost:${env.PORT}`);
    console.log(`[Messenger Server] Accepting client origin: ${env.CLIENT_URL}`);
  });

  const shutdown = async (): Promise<void> => {
    console.log('\n[Messenger Server] Shutting down gracefully...');
    io.close();
    httpServer.close(async () => {
      await disconnectPrisma();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

bootstrap().catch((err) => {
  console.error('[Messenger Server] Failed to start:', err);
  process.exit(1);
});
