import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../../src/app.js';
import { resetTestDatabase, setupTestDatabase, teardownTestDatabase } from '../helpers/testDb.js';

async function registerUser(
  app: ReturnType<typeof createApp>['app'],
  email: string,
  username: string,
  displayName: string,
): Promise<{ id: string; token: string }> {
  const res = await request(app).post('/api/auth/register').send({
    email,
    username,
    displayName,
    password: 'Password123!',
  });
  return { id: res.body.user.id as string, token: res.body.accessToken as string };
}

describe('Conversations & Messages API Integration Tests', () => {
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

  it('supports direct chat, send, reply, edit, react, search, customization, and block', async () => {
    const ali = await registerUser(app, 'ali@t.com', 'ali_t', 'Ali');
    const sara = await registerUser(app, 'sara@t.com', 'sara_t', 'Sara');

    // Start direct conversation
    const directRes = await request(app)
      .post('/api/conversations/direct')
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ targetUserId: sara.id });
    expect(directRes.status).toBe(200);
    const convId = directRes.body.conversation.id as string;

    // Send message
    const sendRes = await request(app)
      .post(`/api/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ content: 'Hello Sara!' });
    expect(sendRes.status).toBe(201);
    const msgId = sendRes.body.message.id as string;

    // Reply from Sara
    const replyRes = await request(app)
      .post(`/api/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${sara.token}`)
      .send({ content: 'Hey Ali!', replyToId: msgId });
    expect(replyRes.status).toBe(201);
    expect(replyRes.body.message.replyTo.id).toBe(msgId);

    // Edit Ali's message
    const editRes = await request(app)
      .patch(`/api/messages/${msgId}`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ content: 'Hello Sara (edited)!' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.message.isEdited).toBe(true);

    // React
    const reactRes = await request(app)
      .post(`/api/messages/${msgId}/reactions`)
      .set('Authorization', `Bearer ${sara.token}`)
      .send({ emoji: '❤️' });
    expect(reactRes.status).toBe(200);
    expect(reactRes.body.reactions).toHaveLength(1);

    // Search messages
    const searchRes = await request(app)
      .get(`/api/conversations/${convId}/messages?q=edited`)
      .set('Authorization', `Bearer ${ali.token}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.messages).toHaveLength(1);

    // Customize theme & quick emoji
    const themeRes = await request(app)
      .patch(`/api/conversations/${convId}`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ themeId: 'berry', quickEmoji: '🔥' });
    expect(themeRes.status).toBe(200);
    expect(themeRes.body.conversation.themeId).toBe('berry');

    // Nickname
    const nickRes = await request(app)
      .put(`/api/conversations/${convId}/nicknames/${sara.id}`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ nickname: 'Sara Dev' });
    expect(nickRes.status).toBe(200);

    // Mute & Pin preference
    const prefRes = await request(app)
      .patch(`/api/conversations/${convId}/preferences`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ isMuted: true, isPinned: true });
    expect(prefRes.status).toBe(200);

    // Block prevents messaging
    const blockRes = await request(app)
      .post(`/api/users/${ali.id}/block`)
      .set('Authorization', `Bearer ${sara.token}`);
    expect(blockRes.status).toBe(204);

    const blockedSend = await request(app)
      .post(`/api/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ content: 'Blocked?' });
    expect(blockedSend.status).toBe(403);
  });

  it('supports creating a group chat, adding members, and leaving', async () => {
    const ali = await registerUser(app, 'ali2@t.com', 'ali_2', 'Ali');
    const sara = await registerUser(app, 'sara2@t.com', 'sara_2', 'Sara');
    const omar = await registerUser(app, 'omar2@t.com', 'omar_2', 'Omar');

    const groupRes = await request(app)
      .post('/api/conversations/group')
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ name: 'SCD Team', participantIds: [sara.id] });
    expect(groupRes.status).toBe(201);
    const groupId = groupRes.body.conversation.id as string;

    const addRes = await request(app)
      .post(`/api/conversations/${groupId}/members`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ userIds: [omar.id] });
    expect(addRes.status).toBe(200);
    expect(addRes.body.conversation.participants).toHaveLength(3);

    const leaveRes = await request(app)
      .delete(`/api/conversations/${groupId}/members/${omar.id}`)
      .set('Authorization', `Bearer ${omar.token}`);
    expect(leaveRes.status).toBe(200);
  });

  it('supports forwarding messages, uploading audio voice notes, and updating group avatar', async () => {
    const ali = await registerUser(app, 'ali3@t.com', 'ali_3', 'Ali');
    const sara = await registerUser(app, 'sara3@t.com', 'sara_3', 'Sara');
    const omar = await registerUser(app, 'omar3@t.com', 'omar_3', 'Omar');

    const directRes = await request(app)
      .post('/api/conversations/direct')
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ targetUserId: sara.id });
    const directId = directRes.body.conversation.id as string;

    const groupRes = await request(app)
      .post('/api/conversations/group')
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ name: 'Forward Target', participantIds: [omar.id] });
    const groupId = groupRes.body.conversation.id as string;

    // Upload audio voice note (persisted in DB)
    const audioPayload = Buffer.from('fake-webm-audio-bytes');
    const uploadRes = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${ali.token}`)
      .attach('file', audioPayload, {
        filename: 'voice-note.webm',
        contentType: 'audio/webm',
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.file.url).toMatch(/\.webm$/);

    // Serve full media from DB
    const serveRes = await request(app).get(uploadRes.body.file.url as string);
    expect(serveRes.status).toBe(200);
    expect(serveRes.headers['accept-ranges']).toBe('bytes');
    expect(serveRes.headers['content-type']).toMatch(/audio\/webm/);

    // Serve HTTP 206 partial Range for mobile audio seeking
    const rangeRes = await request(app)
      .get(uploadRes.body.file.url as string)
      .set('Range', 'bytes=0-3');
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers['content-range']).toBe(`bytes 0-3/${audioPayload.byteLength}`);

    // Send AUDIO message
    const audioMsgRes = await request(app)
      .post(`/api/conversations/${directId}/messages`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ attachments: [uploadRes.body.file] });
    expect(audioMsgRes.status).toBe(201);
    expect(audioMsgRes.body.message.type).toBe('AUDIO');

    // Forward message to group
    const fwdRes = await request(app)
      .post(`/api/messages/${audioMsgRes.body.message.id}/forward`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ targetConversationIds: [groupId] });
    expect(fwdRes.status).toBe(201);
    expect(fwdRes.body.messages).toHaveLength(1);
    expect(fwdRes.body.messages[0].isForwarded).toBe(true);
    expect(fwdRes.body.messages[0].conversationId).toBe(groupId);
    expect(fwdRes.body.messages[0].type).toBe('AUDIO');

    // Update group avatar (admin)
    const avatarRes = await request(app)
      .patch(`/api/conversations/${groupId}`)
      .set('Authorization', `Bearer ${ali.token}`)
      .send({ avatarUrl: '/uploads/group-avatar.png' });
    expect(avatarRes.status).toBe(200);
    expect(avatarRes.body.conversation.avatarUrl).toBe('/uploads/group-avatar.png');
  });

  it('supports looking up a user by exact username for direct invite links', async () => {
    const ali = await registerUser(app, 'ali4@t.com', 'ali_4', 'Ali Four');
    const sara = await registerUser(app, 'sara4@t.com', 'sara_4', 'Sara Four');

    const ok = await request(app)
      .get('/api/users/by-username/sara_4')
      .set('Authorization', `Bearer ${ali.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.user.id).toBe(sara.id);
    expect(ok.body.user.username).toBe('sara_4');

    const withAt = await request(app)
      .get('/api/users/by-username/@sara_4')
      .set('Authorization', `Bearer ${ali.token}`);
    expect(withAt.status).toBe(200);
    expect(withAt.body.user.id).toBe(sara.id);

    const selfRes = await request(app)
      .get('/api/users/by-username/ali_4')
      .set('Authorization', `Bearer ${ali.token}`);
    expect(selfRes.status).toBe(400);

    const missingRes = await request(app)
      .get('/api/users/by-username/does_not_exist')
      .set('Authorization', `Bearer ${ali.token}`);
    expect(missingRes.status).toBe(404);
  });
});
