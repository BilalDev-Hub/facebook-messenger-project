import type { PrismaClient } from '@prisma/client';
import type { PublicUserDTO } from '@messenger/shared';
import type {
  CreateUserData,
  IRefreshTokenRepository,
  IUserRepository,
  RefreshTokenRecord,
  UpdateUserData,
  UserRecord,
} from './interfaces.js';
import { mapPublicUser, mapUserDTO } from './mappers.js';

function toUserRecord(user: import('@prisma/client').User): UserRecord {
  return {
    ...mapUserDTO(user),
    passwordHash: user.passwordHash,
  };
}

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? toUserRecord(user) : null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    return user ? toUserRecord(user) : null;
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({ where: { username: username.toLowerCase() } });
    return user ? toUserRecord(user) : null;
  }

  async findByEmailOrUsername(identifier: string): Promise<UserRecord | null> {
    const normalized = identifier.toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: normalized }, { username: normalized }],
      },
    });
    return user ? toUserRecord(user) : null;
  }

  async create(data: CreateUserData): Promise<UserRecord> {
    const user = await this.prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        username: data.username.toLowerCase(),
        passwordHash: data.passwordHash,
        displayName: data.displayName,
        avatarUrl: data.avatarUrl ?? null,
      },
    });
    return toUserRecord(user);
  }

  async updateProfile(id: string, data: UpdateUserData): Promise<UserRecord> {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.showActiveStatus !== undefined ? { showActiveStatus: data.showActiveStatus } : {}),
      },
    });
    return toUserRecord(user);
  }

  async updatePresence(id: string, isOnline: boolean, lastSeenAt: Date): Promise<UserRecord> {
    const user = await this.prisma.user.update({
      where: { id },
      data: { isOnline, lastSeenAt },
    });
    return toUserRecord(user);
  }

  async searchUsers(query: string, excludeUserId: string, limit = 20): Promise<PublicUserDTO[]> {
    const trimmed = query.trim();
    const users = await this.prisma.user.findMany({
      where: {
        id: { not: excludeUserId },
        ...(trimmed
          ? {
              OR: [
                { displayName: { contains: trimmed } },
                { username: { contains: trimmed.toLowerCase() } },
                { email: { contains: trimmed.toLowerCase() } },
              ],
            }
          : {}),
      },
      orderBy: [{ isOnline: 'desc' }, { displayName: 'asc' }],
      take: limit,
    });
    return users.map(mapPublicUser);
  }

  async listActiveUsers(excludeUserId: string, limit = 20): Promise<PublicUserDTO[]> {
    const users = await this.prisma.user.findMany({
      where: {
        id: { not: excludeUserId },
        isOnline: true,
        showActiveStatus: true,
      },
      orderBy: { displayName: 'asc' },
      take: limit,
    });
    return users.map(mapPublicUser);
  }

  async findPublicByIds(ids: string[]): Promise<PublicUserDTO[]> {
    if (ids.length === 0) return [];
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
    });
    return users.map(mapPublicUser);
  }
}

export class PrismaRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRecord> {
    return this.prisma.refreshToken.create({ data });
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  async revokeByHash(tokenHash: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
