import { Router } from 'express';
import type { MessageController } from '../controllers/message.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  deleteMessageBodySchema,
  editMessageBodySchema,
  forwardMessageBodySchema,
  messageIdParamSchema,
  reactMessageBodySchema,
} from '../validators/message.validator.js';

export function createMessageRoutes(controller: MessageController): Router {
  const router = Router();

  router.use(requireAuth);
  router.patch(
    '/:id',
    validate({ params: messageIdParamSchema, body: editMessageBodySchema }),
    asyncHandler(controller.edit),
  );
  router.delete(
    '/:id',
    validate({ params: messageIdParamSchema, body: deleteMessageBodySchema }),
    asyncHandler(controller.delete),
  );
  router.post(
    '/:id/reactions',
    validate({ params: messageIdParamSchema, body: reactMessageBodySchema }),
    asyncHandler(controller.react),
  );
  router.post(
    '/:id/forward',
    validate({ params: messageIdParamSchema, body: forwardMessageBodySchema }),
    asyncHandler(controller.forward),
  );

  return router;
}
