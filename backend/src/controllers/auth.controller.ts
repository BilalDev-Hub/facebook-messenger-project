import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import type { AuthService } from '../services/auth.service.js';
import { AppError } from '../errors/AppError.js';

const REFRESH_COOKIE_NAME = 'messenger_refresh_token';

function isRequestSecure(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0]?.trim().toLowerCase() === 'https';
  }
  return req.secure;
}

function setRefreshCookie(res: Response, token: string, secure: boolean): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

function clearRefreshCookie(res: Response, secure: boolean): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    path: '/api/auth',
  });
}

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body);
    setRefreshCookie(res, result.refreshToken, isRequestSecure(req));
    res.status(201).json(result.response);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body);
    setRefreshCookie(res, result.refreshToken, isRequestSecure(req));
    res.status(200).json(result.response);
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await this.authService.refresh(token);
    setRefreshCookie(res, result.refreshToken, isRequestSecure(req));
    res.status(200).json(result.response);
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await this.authService.logout(token);
    clearRefreshCookie(res, isRequestSecure(req));
    res.status(204).send();
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.userId) {
      throw AppError.unauthorized();
    }
    const user = await this.authService.getMe(req.userId);
    res.status(200).json({ user });
  };
}
