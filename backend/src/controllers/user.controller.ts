import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import type { ConversationService } from '../services/conversation.service.js';
import type { UserService } from '../services/user.service.js';

export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly conversationService: ConversationService,
  ) {}

  search = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const users = await this.userService.searchUsers(query, req.userId);
    res.status(200).json({ users });
  };

  active = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const users = await this.userService.listActiveUsers(req.userId);
    res.status(200).json({ users });
  };

  byUsername = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const user = await this.userService.findByUsername(req.params.username, req.userId);
    res.status(200).json({ user });
  };

  updateMe = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const user = await this.userService.updateProfile(req.userId, req.body);
    if (req.body.avatarUrl !== undefined || req.body.displayName !== undefined) {
      await this.conversationService.notifyUserConversationsUpdated(req.userId);
    }
    res.status(200).json({ user });
  };

  listBlocked = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const users = await this.userService.listBlockedUsers(req.userId);
    res.status(200).json({ users });
  };

  block = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    await this.userService.blockUser(req.userId, req.params.id);
    await this.conversationService.notifyDirectConversationUpdated(req.userId, req.params.id);
    res.status(204).send();
  };

  unblock = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    await this.userService.unblockUser(req.userId, req.params.id);
    await this.conversationService.notifyDirectConversationUpdated(req.userId, req.params.id);
    res.status(204).send();
  };
}
