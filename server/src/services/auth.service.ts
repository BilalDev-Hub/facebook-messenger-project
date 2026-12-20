import type { AuthResponseDTO, UserDTO } from '@messenger/shared';
import { AppError } from '../errors/AppError.js';
import type { IRefreshTokenRepository, IUserRepository, UserRecord } from '../repositories/interfaces.js';
import {
  generateRefreshToken,
  getRefreshTokenExpiryDate,
  hashToken,
  signAccessToken,
} from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export interface RegisterInput {
  email: string;
  username: string;
  displayName: string;
  password: string;
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface AuthSessionResult {
  response: AuthResponseDTO;
  refreshToken: string;
}

function stripPassword(user: UserRecord): UserDTO {
  const { passwordHash: _ignored, ...dto } = user;
  return dto;
}

export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly refreshTokenRepo: IRefreshTokenRepository,
  ) {}

  private async issueSession(user: UserRecord): Promise<AuthSessionResult> {
    const accessToken = signAccessToken({ sub: user.id, email: user.email });
    const refreshToken = generateRefreshToken();
    const tokenHash = hashToken(refreshToken);

    await this.refreshTokenRepo.create({
      tokenHash,
      userId: user.id,
      expiresAt: getRefreshTokenExpiryDate(),
    });

    return {
      response: {
        accessToken,
        user: stripPassword(user),
      },
      refreshToken,
    };
  }

  async register(input: RegisterInput): Promise<AuthSessionResult> {
    const existingEmail = await this.userRepo.findByEmail(input.email);
    if (existingEmail) {
      throw AppError.conflict('An account with this email already exists.');
    }

    const existingUsername = await this.userRepo.findByUsername(input.username);
    if (existingUsername) {
      throw AppError.conflict('This username is already taken.');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.userRepo.create({
      email: input.email.toLowerCase().trim(),
      username: input.username.toLowerCase().trim(),
      displayName: input.displayName.trim(),
      passwordHash,
    });

    return this.issueSession(created);
  }

  async login(input: LoginInput): Promise<AuthSessionResult> {
    const user = await this.userRepo.findByEmailOrUsername(input.identifier.trim());
    if (!user) {
      throw AppError.unauthorized('Invalid email/username or password.');
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw AppError.unauthorized('Invalid email/username or password.');
    }

    return this.issueSession(user);
  }

  async refresh(rawRefreshToken: string | undefined): Promise<AuthSessionResult> {
    if (!rawRefreshToken) {
      throw AppError.unauthorized('Missing refresh token.');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await this.refreshTokenRepo.findByHash(tokenHash);
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      throw AppError.unauthorized('Refresh token is invalid or expired.');
    }

    const user = await this.userRepo.findById(stored.userId);
    if (!user) {
      await this.refreshTokenRepo.revokeByHash(tokenHash);
      throw AppError.unauthorized('Account no longer exists.');
    }

    await this.refreshTokenRepo.revokeByHash(tokenHash);
    return this.issueSession(user);
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    await this.refreshTokenRepo.revokeByHash(hashToken(rawRefreshToken));
  }

  async getMe(userId: string): Promise<UserDTO> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found.');
    }
    return stripPassword(user);
  }
}
