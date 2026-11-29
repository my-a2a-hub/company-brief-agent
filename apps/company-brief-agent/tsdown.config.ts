import { fileURLToPath } from 'node:url'
import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/server.ts'],
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  dts: false,
  fixedExtension: false,
  alias: {
    '@workspace/shared/a2a': fileURLToPath(new URL('../../packages/shared/src/a2a.ts', import.meta.url)),
    '@workspace/shared/ai': fileURLToPath(new URL('../../packages/shared/src/ai.ts', import.meta.url)),
    '@workspace/shared/utils': fileURLToPath(new URL('../../packages/shared/src/utils.ts', import.meta.url)),
  },
  // Inline the workspace source. Its AI imports stay external through the app's dependencies.
  deps: { alwaysBundle: ['@workspace/shared/a2a', '@workspace/shared/ai', '@workspace/shared/utils'] },
})
