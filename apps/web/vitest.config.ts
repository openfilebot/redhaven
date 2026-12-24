import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  root: here,
  resolve: {
    alias: {
      '@redhaven/vote-core/canister': `${here}../../packages/vote-core/src/canister.ts`,
      '@redhaven/vote-core': `${here}../../packages/vote-core/src/index.ts`,
      '@fairhaven/board-core': `${here}../../vendor/fairhaven/packages/board-core/src/index.ts`,
      'haven-aol/stream': `${here}../../vendor/haven-aol/packages/typescript/src/stream.ts`,
      'haven-aol/stream-player': `${here}../../vendor/haven-aol/packages/typescript/src/stream-player.ts`,
      'haven-aol': `${here}../../vendor/haven-aol/packages/typescript/src/index.ts`,
      '@': `${here}src`,
    },
  },
  test: { include: ['tests/**/*.spec.ts'], environment: 'node' },
})
