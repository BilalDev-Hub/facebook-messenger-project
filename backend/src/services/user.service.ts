import type { PublicUserDTO, UserDTO } from '@messenger/shared';
import { AppError } from '../errors/AppError.js';
import type {
  IBlockRepository,
  IUserRepository,
  UpdateUserData,
  UserRecord,
} from '../repositories/interfaces.js';

function stripPassword(user: UserRecord): UserDTO {
  const { passwordHash: _ignored, ...dto } = user;
  return dto;
}

export class UserService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly blockRepo: IBlockRepository,
  ) {}

  async searchUsers(query: string, requesterId: string): Promise<PublicUserDTO[]> {
    return this.userRepo.searchUsers(query, requesterId, 20);
  }

  async listActiveUsers(requesterId: string): Promise<PublicUserDTO[]> {
    return this.userRepo.listActiveUsers(requesterId, 20);
  }

  async findByUsername(username: string, requesterId: string): Promise<PublicUserDTO> {
    const cleaned = username.trim().replace(/^@/, '').toLowerCase();
    if (!cleaned) {
      throw AppError.badRequest('Username is required.');
    }
    const found = await this.userRepo.findByUsername(cleaned);
    if (!found) {
      throw AppError.notFound(`No user found with username "@${cleaned}".`);
    }
    if (found.id === requesterId) {
      throw AppError.badRequest('You cannot start a direct chat with your own username.');
    }
    return {
      id: found.id,
      username: found.username,
      displayName: found.displayName,
      avatarUrl: found.avatarUrl,
      bio: found.bio,
      isOnline: found.showActiveStatus ? found.isOnline : false,
      lastSeenAt: found.lastSeenAt,
    };
  }

  async updateProfile(userId: string, data: UpdateUserData): Promise<UserDTO> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw AppError.notFound('User not found.');
    }
    const updated = await this.userRepo.updateProfile(userId, data);
    return stripPassword(updated);
  }

  async blockUser(blockerId: string, blockedId: string): Promise<void> {
    if (blockerId === blockedId) {
      throw AppError.badRequest('You cannot block yourself.');
    }
    const target = await this.userRepo.findById(blockedId);
    if (!target) {
      throw AppError.notFound('Target user not found.');
    }
    await this.blockRepo.block(blockerId, blockedId);
  }

  async unblockUser(blockerId: string, blockedId: string): Promise<void> {
    await this.blockRepo.unblock(blockerId, blockedId);
  }

  async listBlockedUsers(blockerId: string): Promise<PublicUserDTO[]> {
    return this.blockRepo.listBlockedUsers(blockerId);
  }
}
