import { Router } from 'express';
import type { ConversationController } from '../controllers/conversation.controller.js';
import type { MessageController } from '../controllers/message.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  addMembersSchema,
  conversationIdParamSchema,
  conversationMemberParamsSchema,
  createDirectSchema,
  createGroupSchema,
  listConversationsQuerySchema,
  setNicknameSchema,
  updateConversationSchema,
  updatePreferencesSchema,
} from '../validators/conversation.validator.js';
import { listMessagesQuerySchema, sendMessageBodySchema } from '../validators/message.validator.js';

export function createConversationRoutes(
  conversationController: ConversationController,
  messageController: MessageController,
): Router {
  const router = Router();

  router.use(requireAuth);
  router.get(
    '/',
    validate({ query: listConversationsQuerySchema }),
    asyncHandler(conversationController.list),
  );
  router.post(
    '/direct',
    validate({ body: createDirectSchema }),
    asyncHandler(conversationController.getOrCreateDirect),
  );
  router.post(
    '/group',
    validate({ body: createGroupSchema }),
    asyncHandler(conversationController.createGroup),
  );
  router.get(
    '/:id',
    validate({ params: conversationIdParamSchema }),
    asyncHandler(conversationController.getById),
  );
  router.patch(
    '/:id',
    validate({ params: conversationIdParamSchema, body: updateConversationSchema }),
    asyncHandler(conversationController.update),
  );
  router.patch(
    '/:id/preferences',
    validate({ params: conversationIdParamSchema, body: updatePreferencesSchema }),
    asyncHandler(conversationController.updatePreferences),
  );
  router.put(
    '/:id/nicknames/:targetUserId',
    validate({ params: conversationMemberParamsSchema, body: setNicknameSchema }),
    asyncHandler(conversationController.setNickname),
  );
  router.post(
    '/:id/members',
    validate({ params: conversationIdParamSchema, body: addMembersSchema }),
    asyncHandler(conversationController.addMembers),
  );
  router.delete(
    '/:id/members/:targetUserId',
    validate({ params: conversationMemberParamsSchema }),
    asyncHandler(conversationController.removeMember),
  );

  // Nested message routes
  router.get(
    '/:id/messages',
    validate({ params: conversationIdParamSchema, query: listMessagesQuerySchema }),
    asyncHandler(messageController.list),
  );
  router.post(
    '/:id/messages',
    validate({ params: conversationIdParamSchema, body: sendMessageBodySchema }),
    asyncHandler(messageController.send),
  );
  router.post(
    '/:id/read',
    validate({ params: conversationIdParamSchema }),
    asyncHandler(messageController.markRead),
  );

  return router;
}
