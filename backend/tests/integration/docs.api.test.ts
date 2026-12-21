import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../../src/app.js';
import { setupTestDatabase, teardownTestDatabase } from '../helpers/testDb.js';

describe('OpenAPI / Swagger Documentation Endpoints', () => {
  let prisma: PrismaClient;
  let app: ReturnType<typeof createApp>['app'];

  beforeAll(() => {
    prisma = setupTestDatabase();
    app = createApp(prisma).app;
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('serves valid OpenAPI 3.0.3 JSON spec at /api/docs.json', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/api/auth/login']).toBeDefined();
    expect(res.body.paths['/api/conversations']).toBeDefined();
    expect(res.body.paths['/api/messages/{id}/forward']).toBeDefined();
    expect(res.body.paths['/api/uploads']).toBeDefined();
  });

  it('serves interactive Swagger UI HTML at /api/docs/', async () => {
    const res = await request(app).get('/api/docs/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('swagger-ui');
  });
});
