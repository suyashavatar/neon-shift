import { spawnSync } from 'node:child_process';

for (const [entry, args] of [
  ['node_modules/vite/bin/vite.js', ['build']],
  ['node_modules/@playwright/test/cli.js', ['test']],
]) {
  const result = spawnSync(process.execPath, [entry, ...args], {
    stdio: 'inherit',
    env: { ...process.env, TEST_PREVIEW: '1' },
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
