import express from 'express';
import fs from 'fs';
import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { PrismaClient } from '@prisma/client';
import { createCorsOriginHandler } from './config/cors.js';
import { env } from './config/env.js';
import { openApiSpec } from './docs/openapi.js';
import { AuthController } from './controllers/auth.controller.js';
import { ConversationController } from './controllers/conversation.controller.js';
import { MessageController } from './controllers/message.controller.js';
import { UploadController } from './controllers/upload.controller.js';
import { UserController } from './controllers/user.controller.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { UPLOADS_DIR } from './middleware/upload.middleware.js';
import { PrismaBlockRepository } from './repositories/block.repository.js';
import { PrismaConversationRepository } from './repositories/conversation.repository.js';
import { PrismaFileRepository } from './repositories/file.repository.js';
import type { RealtimeEmitter } from './repositories/interfaces.js';
import { PrismaMessageRepository } from './repositories/message.repository.js';
import { PrismaRefreshTokenRepository, PrismaUserRepository } from './repositories/user.repository.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { createConversationRoutes } from './routes/conversation.routes.js';
import { createMessageRoutes } from './routes/message.routes.js';
import { createUploadRoutes } from './routes/upload.routes.js';
import { createUserRoutes } from './routes/user.routes.js';
import { AuthService } from './services/auth.service.js';
import { ConversationService } from './services/conversation.service.js';
import { MessageService } from './services/message.service.js';
import { PresenceService } from './services/presence.service.js';
import { UserService } from './services/user.service.js';
import { asyncHandler } from './utils/asyncHandler.js';

export interface AppContext {
  app: express.Express;
  setRealtimeEmitter: (emitter: RealtimeEmitter) => void;
  services: {
    authService: AuthService;
    userService: UserService;
    conversationService: ConversationService;
    messageService: MessageService;
    presenceService: PresenceService;
  };
  repositories: {
    userRepo: PrismaUserRepository;
    refreshTokenRepo: PrismaRefreshTokenRepository;
    conversationRepo: PrismaConversationRepository;
    messageRepo: PrismaMessageRepository;
    blockRepo: PrismaBlockRepository;
    fileRepo: PrismaFileRepository;
  };
}

export function createApp(prisma: PrismaClient): AppContext {
  const app = express();
  app.set('trust proxy', 1);
  let realtimeEmitter: RealtimeEmitter | null = null;
  const getEmitter = () => realtimeEmitter;

  // Composition Root — Repositories
  const userRepo = new PrismaUserRepository(prisma);
  const refreshTokenRepo = new PrismaRefreshTokenRepository(prisma);
  const conversationRepo = new PrismaConversationRepository(prisma);
  const messageRepo = new PrismaMessageRepository(prisma);
  const blockRepo = new PrismaBlockRepository(prisma);
  const fileRepo = new PrismaFileRepository(prisma);

  // Composition Root — Services (Constructor DI)
  const authService = new AuthService(userRepo, refreshTokenRepo);
  const userService = new UserService(userRepo, blockRepo);
  const conversationService = new ConversationService(
    conversationRepo,
    messageRepo,
    userRepo,
    getEmitter,
  );
  const messageService = new MessageService(messageRepo, conversationRepo, blockRepo, getEmitter);
  const presenceService = new PresenceService(userRepo);

  // Composition Root — Controllers
  const authController = new AuthController(authService);
  const userController = new UserController(userService, conversationService);
  const conversationController = new ConversationController(conversationService);
  const messageController = new MessageController(messageService);
  const uploadController = new UploadController(fileRepo);

  // Global Security & Parsing Middleware
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: createCorsOriginHandler(),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  // Uploaded media files (DB-backed with HTTP Range support, falling back to legacy local disk)
  app.get('/uploads/:filename', asyncHandler(uploadController.serve));
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    }),
  );

  // Health check
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'facebook-messenger-mvp' });
  });

  // Interactive OpenAPI / Swagger Docs
  app.get('/api/docs.json', (_req, res) => {
    res.status(200).json(openApiSpec);
  });
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, { customSiteTitle: 'Messenger API Docs' }),
  );

  // API Routes
  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/users', createUserRoutes(userController));
  app.use('/api/conversations', createConversationRoutes(conversationController, messageController));
  app.use('/api/messages', createMessageRoutes(messageController));
  app.use('/api/uploads', createUploadRoutes(uploadController));

  // Optional unified single-port frontend serving (for LAN / external tunnels / production)
  const frontendDistDir = path.resolve(process.cwd(), '../frontend/dist');
  const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
  if (
    (env.SERVE_FRONTEND || env.NODE_ENV === 'production') &&
    fs.existsSync(frontendIndexHtml)
  ) {
    app.use(express.static(frontendDistDir));
    app.get(/^(?!\/api(?:\/|$)|\/uploads(?:\/|$)|\/socket\.io(?:\/|$)).*/, (_req, res) => {
      res.sendFile(frontendIndexHtml);
    });
  }

  // 404 fallback
  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found.',
      },
    });
  });

  // Global error handler
  app.use(errorMiddleware);

  return {
    app,
    setRealtimeEmitter: (emitter) => {
      realtimeEmitter = emitter;
    },
    services: {
      authService,
      userService,
      conversationService,
      messageService,
      presenceService,
    },
    repositories: {
      userRepo,
      refreshTokenRepo,
      conversationRepo,
      messageRepo,
      blockRepo,
      fileRepo,
    },
  };
}
