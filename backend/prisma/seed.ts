import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';

async function seed(): Promise<void> {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('[Seed] Database already has users. Skipping seed to preserve data.');
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const usersData = [
    {
      email: 'ali@messenger.demo',
      username: 'ali_khan',
      displayName: 'Ali Khan',
      bio: 'CS Senior | Building Facebook Messenger MVP with Clean Architecture',
    },
    {
      email: 'sara@messenger.demo',
      username: 'sara_ahmed',
      displayName: 'Sara Ahmed',
      bio: 'Frontend Engineer | React & TypeScript enthusiast',
    },
    {
      email: 'omar@messenger.demo',
      username: 'omar_raza',
      displayName: 'Omar Raza',
      bio: 'Backend & Distributed Systems | Node.js & SQLite',
    },
    {
      email: 'zara@messenger.demo',
      username: 'zara_malik',
      displayName: 'Zara Malik',
      bio: 'UI/UX Designer | Dark mode advocate',
    },
  ];

  const users = new Map<string, { id: string; displayName: string }>();
  for (const data of usersData) {
    const user = await prisma.user.upsert({
      where: { email: data.email },
      create: {
        email: data.email,
        username: data.username,
        displayName: data.displayName,
        bio: data.bio,
        passwordHash,
      },
      update: {
        displayName: data.displayName,
        bio: data.bio,
      },
    });
    users.set(data.username, { id: user.id, displayName: user.displayName });
  }

  const ali = users.get('ali_khan')!;
  const sara = users.get('sara_ahmed')!;
  const omar = users.get('omar_raza')!;
  const zara = users.get('zara_malik')!;

  const existingConversations = await prisma.conversation.count();
  if (existingConversations > 0) {
    console.log('[Seed] Conversations already exist. Demo users updated idempotently.');
    return;
  }

  const now = Date.now();
  const minAgo = (m: number) => new Date(now - m * 60_000);

  // 1. Direct conversation: Ali <-> Sara
  const directSara = await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      themeId: 'berry',
      quickEmoji: '❤️',
      createdById: ali.id,
      lastMessageAt: minAgo(3),
      participants: {
        create: [
          { userId: ali.id, role: 'MEMBER', lastReadAt: minAgo(3) },
          { userId: sara.id, role: 'MEMBER', lastReadAt: minAgo(10) },
        ],
      },
    },
  });

  const m1 = await prisma.message.create({
    data: {
      conversationId: directSara.id,
      senderId: sara.id,
      type: 'TEXT',
      content: 'Hey Ali! Did we finish the Prisma schema for our SCD project?',
      createdAt: minAgo(25),
    },
  });
  const m2 = await prisma.message.create({
    data: {
      conversationId: directSara.id,
      senderId: ali.id,
      type: 'TEXT',
      content: 'Yes! Clean layered architecture with Repository pattern & Zod validation is all wired up.',
      replyToId: m1.id,
      createdAt: minAgo(20),
    },
  });
  await prisma.reaction.create({
    data: { messageId: m2.id, userId: sara.id, emoji: '❤️' },
  });
  await prisma.messageReceipt.create({
    data: { messageId: m2.id, userId: sara.id, status: 'SEEN' },
  });
  await prisma.message.create({
    data: {
      conversationId: directSara.id,
      senderId: sara.id,
      type: 'TEXT',
      content: 'Awesome! Let’s test real-time Socket.IO in two browser windows before the lab demo.',
      createdAt: minAgo(3),
    },
  });

  // 2. Direct conversation: Ali <-> Omar
  const directOmar = await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      themeId: 'ocean',
      quickEmoji: '🔥',
      createdById: omar.id,
      lastMessageAt: minAgo(45),
      participants: {
        create: [
          { userId: ali.id, role: 'MEMBER', lastReadAt: minAgo(40) },
          { userId: omar.id, role: 'MEMBER', lastReadAt: minAgo(45) },
        ],
      },
    },
  });
  const o1 = await prisma.message.create({
    data: {
      conversationId: directOmar.id,
      senderId: omar.id,
      type: 'TEXT',
      content: 'All backend unit & integration tests are green against the isolated test DB!',
      createdAt: minAgo(50),
    },
  });
  await prisma.reaction.create({
    data: { messageId: o1.id, userId: ali.id, emoji: '👍' },
  });
  await prisma.message.create({
    data: {
      conversationId: directOmar.id,
      senderId: ali.id,
      type: 'TEXT',
      content: 'Nice work! I am also updating docs/PROMPT_LOG.md for Submission #2.',
      createdAt: minAgo(45),
    },
  });

  // 3. Group conversation: SCD Project Team
  const groupTeam = await prisma.conversation.create({
    data: {
      type: 'GROUP',
      name: 'SCD Project Team',
      themeId: 'classic',
      quickEmoji: '👍',
      createdById: ali.id,
      lastMessageAt: minAgo(1),
      participants: {
        create: [
          { userId: ali.id, role: 'ADMIN', isPinned: true, lastReadAt: minAgo(1) },
          { userId: sara.id, role: 'MEMBER', lastReadAt: minAgo(15) },
          { userId: omar.id, role: 'MEMBER', lastReadAt: minAgo(15) },
          { userId: zara.id, role: 'MEMBER', lastReadAt: minAgo(15) },
        ],
      },
    },
  });

  await prisma.message.create({
    data: {
      conversationId: groupTeam.id,
      senderId: ali.id,
      type: 'SYSTEM',
      content: 'Ali Khan created the group "SCD Project Team".',
      createdAt: minAgo(120),
    },
  });
  await prisma.message.create({
    data: {
      conversationId: groupTeam.id,
      senderId: zara.id,
      type: 'TEXT',
      content: 'The 3-pane Messenger UI with Dark Mode & chat themes looks super crisp!',
      createdAt: minAgo(35),
    },
  });
  const g2 = await prisma.message.create({
    data: {
      conversationId: groupTeam.id,
      senderId: ali.id,
      type: 'TEXT',
      content: 'Welcome team! Try replying, reacting, editing, unsending, or uploading a file.',
      createdAt: minAgo(12),
    },
  });
  await prisma.reaction.createMany({
    data: [
      { messageId: g2.id, userId: sara.id, emoji: '😂' },
      { messageId: g2.id, userId: omar.id, emoji: '👍' },
      { messageId: g2.id, userId: zara.id, emoji: '❤️' },
    ],
  });
  await prisma.message.create({
    data: {
      conversationId: groupTeam.id,
      senderId: omar.id,
      type: 'TEXT',
      content: 'Ready for the final lab demonstration 🚀',
      createdAt: minAgo(1),
    },
  });

  console.log('[Seed] Seeded 4 demo users (password: Password123!) and 3 conversations.');
}

seed()
  .catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
