import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import type { ConversationService } from '../services/conversation.service.js';

export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const archived = (req.query.archived as unknown) === true || req.query.archived === 'true';
    const conversations = await this.conversationService.listConversations(req.userId, archived);
    res.status(200).json({ conversations });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.getConversation(req.params.id, req.userId);
    res.status(200).json({ conversation });
  };

  getOrCreateDirect = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.getOrCreateDirect(
      req.userId,
      req.body.targetUserId,
    );
    res.status(200).json({ conversation });
  };

  createGroup = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.createGroup(req.userId, req.body);
    res.status(201).json({ conversation });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.updateConversation(
      req.params.id,
      req.userId,
      req.body,
    );
    res.status(200).json({ conversation });
  };

  updatePreferences = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.updatePreferences(
      req.params.id,
      req.userId,
      req.body,
    );
    res.status(200).json({ conversation });
  };

  setNickname = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.setNickname(
      req.params.id,
      req.userId,
      req.params.targetUserId,
      req.body.nickname,
    );
    res.status(200).json({ conversation });
  };

  addMembers = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.addMembers(
      req.params.id,
      req.userId,
      req.body.userIds,
    );
    res.status(200).json({ conversation });
  };

  removeMember = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const conversation = await this.conversationService.removeMember(
      req.params.id,
      req.userId,
      req.params.targetUserId,
    );
    res.status(200).json({ conversation });
  };
}
