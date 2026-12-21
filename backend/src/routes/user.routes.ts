import { Router } from 'express';
import type { UserController } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  searchUsersQuerySchema,
  updateProfileSchema,
  userIdParamSchema,
} from '../validators/user.validator.js';

export function createUserRoutes(controller: UserController): Router {
  const router = Router();

  router.use(requireAuth);
  router.get(
    '/search',
    validate({ query: searchUsersQuerySchema }),
    asyncHandler(controller.search),
  );
  router.get('/active', asyncHandler(controller.active));
  router.patch('/me', validate({ body: updateProfileSchema }), asyncHandler(controller.updateMe));
  router.get('/blocked', asyncHandler(controller.listBlocked));
  router.post('/:id/block', validate({ params: userIdParamSchema }), asyncHandler(controller.block));
  router.delete(
    '/:id/block',
    validate({ params: userIdParamSchema }),
    asyncHandler(controller.unblock),
  );

  return router;
}
