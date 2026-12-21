import { Router } from 'express';
import type { UploadController } from '../controllers/upload.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { uploadRateLimiter } from '../middleware/rateLimit.middleware.js';
import { uploadSingle } from '../middleware/upload.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createUploadRoutes(controller: UploadController): Router {
  const router = Router();

  router.post('/', requireAuth, uploadRateLimiter, uploadSingle, asyncHandler(controller.upload));

  return router;
}
