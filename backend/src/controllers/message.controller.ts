import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import type { MessageService } from '../services/message.service.js';

export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const limit = typeof req.query.limit === 'number' ? req.query.limit : undefined;
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;
    const mediaOnly =
      (req.query.mediaOnly as unknown) === true || req.query.mediaOnly === 'true';

    const result = await this.messageService.listMessages(req.params.id, req.userId, {
      limit,
      cursor,
      query,
      mediaOnly,
    });
    res.status(200).json(result);
  };

  send = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const message = await this.messageService.sendMessage(req.userId, {
      conversationId: req.params.id,
      type: req.body.type,
      content: req.body.content,
      replyToId: req.body.replyToId,
      attachments: req.body.attachments,
    });
    res.status(201).json({ message });
  };

  edit = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const message = await this.messageService.editMessage(
      req.userId,
      req.params.id,
      req.body.content,
    );
    res.status(200).json({ message });
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const scope = (req.body?.scope ?? req.query?.scope ?? 'me') as 'me' | 'everyone';
    const result = await this.messageService.deleteMessage(req.userId, req.params.id, scope);
    res.status(200).json(result);
  };

  react = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const result = await this.messageService.toggleReaction(
      req.userId,
      req.params.id,
      req.body.emoji,
    );
    res.status(200).json(result);
  };

  markRead = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const messageIds = await this.messageService.markConversationSeen(req.userId, req.params.id);
    res.status(200).json({ messageIds });
  };

  forward = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) throw AppError.unauthorized();
    const messages = await this.messageService.forwardMessage(
      req.userId,
      req.params.id,
      req.body.targetConversationIds,
    );
    res.status(201).json({ messages });
  };
}
