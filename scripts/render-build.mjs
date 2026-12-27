import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function run(cmd, args, cwd = rootDir) {
  console.log(`\n[render-build] Running: ${cmd} ${args.join(' ')} (cwd=${path.relative(rootDir, cwd) || '.'})`);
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

run('npm', ['install', '--include=dev'], path.join(rootDir, 'shared'));
run('npm', ['run', 'build'], path.join(rootDir, 'shared'));

run('npm', ['install', '--include=dev'], path.join(rootDir, 'backend'));
if (isPostgres) {
  console.log('[render-build] Generating Prisma Client for PostgreSQL...');
  run('npx', ['prisma', 'generate', '--schema=prisma/schema.postgres.prisma'], path.join(rootDir, 'backend'));
} else {
  console.log('[render-build] Generating Prisma Client for SQLite...');
  run('npx', ['prisma', 'generate'], path.join(rootDir, 'backend'));
}
run('npm', ['run', 'build'], path.join(rootDir, 'backend'));

run('npm', ['install', '--include=dev'], path.join(rootDir, 'frontend'));
run('npm', ['run', 'build'], path.join(rootDir, 'frontend'));

console.log('\n[render-build] All packages built successfully!');
