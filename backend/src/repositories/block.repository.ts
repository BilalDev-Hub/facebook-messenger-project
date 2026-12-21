import type { PrismaClient } from '@prisma/client';
import type { PublicUserDTO } from '@messenger/shared';
import type { IBlockRepository } from './interfaces.js';
import { mapPublicUser } from './mappers.js';

export class PrismaBlockRepository implements IBlockRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const row = await this.prisma.blockedUser.findUnique({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      select: { id: true },
    });
    return row !== null;
  }

  async getBlockStatus(
    userAId: string,
    userBId: string,
  ): Promise<{ isBlockedByA: boolean; isBlockedByB: boolean }> {
    const rows = await this.prisma.blockedUser.findMany({
      where: {
        OR: [
          { blockerId: userAId, blockedId: userBId },
          { blockerId: userBId, blockedId: userAId },
        ],
      },
    });
    return {
      isBlockedByA: rows.some((r) => r.blockerId === userAId),
      isBlockedByB: rows.some((r) => r.blockerId === userBId),
    };
  }

  async block(blockerId: string, blockedId: string): Promise<void> {
    await this.prisma.blockedUser.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
    });
  }

  async unblock(blockerId: string, blockedId: string): Promise<void> {
    await this.prisma.blockedUser.deleteMany({
      where: { blockerId, blockedId },
    });
  }

  async listBlockedUsers(blockerId: string): Promise<PublicUserDTO[]> {
    const rows = await this.prisma.blockedUser.findMany({
      where: { blockerId },
      include: { blocked: true },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => mapPublicUser(r.blocked));
  }
}
