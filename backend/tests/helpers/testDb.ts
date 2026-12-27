import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

let testPrisma: PrismaClient | null = null;

export function setupTestDatabase(): PrismaClient {
  if (!testPrisma) {
    execSync('npx prisma db push --skip-generate --accept-data-loss', {
      cwd: process.cwd(),
      env: {
        ...process.env,
        DATABASE_URL: 'file:./test.db',
      },
      stdio: 'pipe',
    });
    testPrisma = new PrismaClient({
      datasources: {
        db: { url: 'file:./test.db' },
      },
    });
  }
  return testPrisma;
}

export async function resetTestDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.storedFile.deleteMany();
  await prisma.messageReceipt.deleteMany();
  await prisma.reaction.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.message.deleteMany();
  await prisma.participant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.blockedUser.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
}

export async function teardownTestDatabase(): Promise<void> {
  if (testPrisma) {
    await testPrisma.$disconnect();
    testPrisma = null;
  }
}
