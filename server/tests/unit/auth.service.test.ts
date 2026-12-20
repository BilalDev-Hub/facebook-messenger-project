import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  IRefreshTokenRepository,
  IUserRepository,
  RefreshTokenRecord,
  UserRecord,
} from '../../src/repositories/interfaces.js';
import { AuthService } from '../../src/services/auth.service.js';
import { hashPassword } from '../../src/utils/password.js';

describe('AuthService (Unit with Mocked Repositories)', () => {
  let users: Map<string, UserRecord>;
  let tokens: Map<string, RefreshTokenRecord>;
  let userRepo: IUserRepository;
  let refreshRepo: IRefreshTokenRepository;
  let authService: AuthService;
  let idSeq: number;

  beforeEach(() => {
    users = new Map();
    tokens = new Map();
    idSeq = 1;

    userRepo = {
      findById: vi.fn(async (id) => users.get(id) ?? null),
      findByEmail: vi.fn(async (email) => {
        for (const u of users.values()) if (u.email === email.toLowerCase()) return u;
        return null;
      }),
      findByUsername: vi.fn(async (username) => {
        for (const u of users.values()) if (u.username === username.toLowerCase()) return u;
        return null;
      }),
      findByEmailOrUsername: vi.fn(async (identifier) => {
        const lower = identifier.toLowerCase();
        for (const u of users.values()) {
          if (u.email === lower || u.username === lower) return u;
        }
        return null;
      }),
      create: vi.fn(async (data) => {
        const now = new Date().toISOString();
        const user: UserRecord = {
          id: `user-${idSeq++}`,
          email: data.email,
          username: data.username,
          displayName: data.displayName,
          passwordHash: data.passwordHash,
          avatarUrl: data.avatarUrl ?? null,
          bio: null,
          showActiveStatus: true,
          isOnline: false,
          lastSeenAt: now,
          createdAt: now,
          updatedAt: now,
        };
        users.set(user.id, user);
        return user;
      }),
      updateProfile: vi.fn(),
      updatePresence: vi.fn(),
      searchUsers: vi.fn(async () => []),
      listActiveUsers: vi.fn(async () => []),
      findPublicByIds: vi.fn(async () => []),
    };

    refreshRepo = {
      create: vi.fn(async (data) => {
        const record: RefreshTokenRecord = {
          id: `rt-${idSeq++}`,
          tokenHash: data.tokenHash,
          userId: data.userId,
          expiresAt: data.expiresAt,
          revokedAt: null,
          createdAt: new Date(),
        };
        tokens.set(record.tokenHash, record);
        return record;
      }),
      findByHash: vi.fn(async (hash) => tokens.get(hash) ?? null),
      revokeByHash: vi.fn(async (hash) => {
        const found = tokens.get(hash);
        if (found) found.revokedAt = new Date();
      }),
      revokeAllForUser: vi.fn(async (userId) => {
        for (const t of tokens.values()) {
          if (t.userId === userId) t.revokedAt = new Date();
        }
      }),
    };

    authService = new AuthService(userRepo, refreshRepo);
  });

  it('registers a new user with hashed password and issues tokens', async () => {
    const result = await authService.register({
      email: 'Test@Example.com',
      username: 'test_user',
      displayName: 'Test User',
      password: 'Password123!',
    });

    expect(result.response.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(result.response.user.email).toBe('test@example.com');
    expect('passwordHash' in result.response.user).toBe(false);

    const saved = await userRepo.findByEmail('test@example.com');
    expect(saved?.passwordHash).not.toBe('Password123!');
  });

  it('rejects duplicate email registration with 409 conflict', async () => {
    await authService.register({
      email: 'dup@example.com',
      username: 'user_one',
      displayName: 'User One',
      password: 'Password123!',
    });

    await expect(
      authService.register({
        email: 'dup@example.com',
        username: 'user_two',
        displayName: 'User Two',
        password: 'Password123!',
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    const hash = await hashPassword('Secret123!');
    users.set('u1', {
      id: 'u1',
      email: 'ali@example.com',
      username: 'ali',
      displayName: 'Ali',
      passwordHash: hash,
      avatarUrl: null,
      bio: null,
      showActiveStatus: true,
      isOnline: false,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const ok = await authService.login({ identifier: 'ali@example.com', password: 'Secret123!' });
    expect(ok.response.user.id).toBe('u1');

    await expect(
      authService.login({ identifier: 'ali', password: 'WrongPassword' }),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rotates refresh tokens and rejects reused/revoked tokens', async () => {
    const initial = await authService.register({
      email: 'rot@example.com',
      username: 'rot_user',
      displayName: 'Rot User',
      password: 'Password123!',
    });

    const rotated = await authService.refresh(initial.refreshToken);
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);

    await expect(authService.refresh(initial.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it('revokes refresh token on logout', async () => {
    const session = await authService.register({
      email: 'out@example.com',
      username: 'out_user',
      displayName: 'Out User',
      password: 'Password123!',
    });

    await authService.logout(session.refreshToken);
    await expect(authService.refresh(session.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
    });
  });
});
