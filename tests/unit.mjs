import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const args = existsSync('node_modules/vitest/vitest.mjs')
  ? ['node_modules/vitest/vitest.mjs', 'run', '--globals']
  : ['--test', 'packages/game-engine/*.test.ts', 'apps/server/*.test.ts']
process.exitCode = spawnSync(process.execPath, args, { stdio: 'inherit' }).status ?? 1
