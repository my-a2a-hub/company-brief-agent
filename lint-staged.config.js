export default {
  '*.{js,cjs,mjs,ts,cts,mts,tsx}': ['biome check --write --no-errors-on-unmatched', 'eslint --no-warn-ignored'],
  '*.{json,jsonc}': 'biome format --write --no-errors-on-unmatched',
  '*.{md,yaml,yml}': 'prettier --write',
}
