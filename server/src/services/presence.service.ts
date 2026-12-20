import type { PresenceUpdateEvent } from '@messenger/shared';
import type { IUserRepository } from '../repositories/interfaces.js';

export class PresenceService {
  private readonly connections = new Map<string, Set<string>>();

  constructor(private readonly userRepo: IUserRepository) {}

  isUserConnected(userId: string): boolean {
    const set = this.connections.get(userId);
    return set !== undefined && set.size > 0;
  }

  async userConnected(userId: string, socketId: string): Promise<PresenceUpdateEvent | null> {
    let set = this.connections.get(userId);
    const wasOffline = !set || set.size === 0;
    if (!set) {
      set = new Set();
      this.connections.set(userId, set);
    }
    set.add(socketId);

    if (!wasOffline) {
      return null;
    }

    const now = new Date();
    const updated = await this.userRepo.updatePresence(userId, true, now);
    if (!updated.showActiveStatus) {
      return null;
    }

    return {
      userId,
      isOnline: true,
      lastSeenAt: now.toISOString(),
    };
  }

  async userDisconnected(userId: string, socketId: string): Promise<PresenceUpdateEvent | null> {
    const set = this.connections.get(userId);
    if (!set) return null;

    set.delete(socketId);
    if (set.size > 0) {
      return null;
    }

    this.connections.delete(userId);
    const now = new Date();
    const updated = await this.userRepo.updatePresence(userId, false, now);
    if (!updated.showActiveStatus) {
      return null;
    }

    return {
      userId,
      isOnline: false,
      lastSeenAt: now.toISOString(),
    };
  }
}
