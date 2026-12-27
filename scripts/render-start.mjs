import { spawn, spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const backendDir = path.join(rootDir, 'backend');

function runSync(cmd, args, cwd = backendDir) {
  console.log(`[render-start] Running: ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

const isPostgres =
  process.env.DB_PROVIDER === 'postgresql' ||
  /^postgres(ql)?:\/\//i.test(process.env.DATABASE_URL ?? '');

if (isPostgres) {
  console.log('[render-start] Syncing PostgreSQL schema (non-destructive db push)...');
  runSync('npx', ['prisma', 'db', 'push', '--skip-generate', '--schema=prisma/schema.postgres.prisma']);
} else {
  console.log('[render-start] Running SQLite migrations...');
  runSync('npx', ['prisma', 'migrate', 'deploy']);
}

console.log('[render-start] Running idempotent seed (skips if users already exist)...');
runSync('npx', ['tsx', 'prisma/seed.ts']);

console.log('[render-start] Starting unified Messenger server...');
const child = spawn(process.execPath, ['dist/server.js'], {
  cwd: backendDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    SERVE_FRONTEND: 'true',
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});

process.on('SIGINT', () => child.kill('SIGINT'));
process.on('SIGTERM', () => child.kill('SIGTERM'));
