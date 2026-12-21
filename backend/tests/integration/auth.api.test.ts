import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../../src/app.js';
import { resetTestDatabase, setupTestDatabase, teardownTestDatabase } from '../helpers/testDb.js';

describe('Auth API Integration Tests', () => {
  let prisma: PrismaClient;
  let app: ReturnType<typeof createApp>['app'];

  beforeAll(() => {
    prisma = setupTestDatabase();
    app = createApp(prisma).app;
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('registers, fetches /me, refreshes, and logs out a user', async () => {
    const agent = request.agent(app);

    const reg = await agent.post('/api/auth/register').send({
      email: 'ali@test.com',
      username: 'ali_test',
      displayName: 'Ali Test',
      password: 'Password123!',
    });

    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toBeTruthy();
    expect(reg.body.user.email).toBe('ali@test.com');

    const token = reg.body.accessToken as string;

    const me = await agent.get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.username).toBe('ali_test');

    const refresh = await agent.post('/api/auth/refresh');
    expect(refresh.status).toBe(200);
    expect(refresh.body.accessToken).toBeTruthy();

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);

    const refreshAfterLogout = await agent.post('/api/auth/refresh');
    expect(refreshAfterLogout.status).toBe(401);
  });

  it('returns 400 on invalid registration payload', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      username: 'a',
      displayName: 'X',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 401 when accessing /me without a valid token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('logs in an existing user with email or username', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'sara@test.com',
      username: 'sara_test',
      displayName: 'Sara Test',
      password: 'Password123!',
    });

    const login = await request(app).post('/api/auth/login').send({
      identifier: 'sara_test',
      password: 'Password123!',
    });

    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe('sara@test.com');
  });
});
