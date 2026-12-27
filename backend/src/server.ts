import http from 'http';
import os from 'os';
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

  httpServer.listen(env.PORT, env.HOST, () => {
    console.log(`[Messenger Server] Running on http://localhost:${env.PORT}`);
    const nets = os.networkInterfaces();
    for (const iface of Object.values(nets)) {
      if (!iface) continue;
      for (const info of iface) {
        if (info.family === 'IPv4' && !info.internal) {
          console.log(`[Messenger Server] Network address: http://${info.address}:${env.PORT}`);
        }
      }
    }
    if (env.SERVE_FRONTEND || env.NODE_ENV === 'production') {
      console.log('[Messenger Server] Unified frontend serving enabled (single-port mode).');
    }
    console.log(`[Messenger Server] Allowed origins: ${env.CLIENT_URL} (+ LAN/tunnel in dev)`);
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
