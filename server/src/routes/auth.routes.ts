import { Router } from 'express';
import type { AuthController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

export function createAuthRoutes(controller: AuthController): Router {
  const router = Router();

  router.post(
    '/register',
    authRateLimiter,
    validate({ body: registerSchema }),
    asyncHandler(controller.register),
  );
  router.post(
    '/login',
    authRateLimiter,
    validate({ body: loginSchema }),
    asyncHandler(controller.login),
  );
  router.post('/refresh', authRateLimiter, asyncHandler(controller.refresh));
  router.post('/logout', asyncHandler(controller.logout));
  router.get('/me', requireAuth, asyncHandler(controller.me));

  return router;
}
