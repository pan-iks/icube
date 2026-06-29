import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'

const run = (cmd) => {
  console.log(`\n> ${cmd}`)
  execSync(cmd, { stdio: 'inherit' })
}

// Clean dist
rmSync('dist', { recursive: true, force: true })

// 1. React library build (ESM + CJS) + DTS declarations
run('npx vite build --config vite.config.react.ts')

// 2. Vanilla/IIFE build (bundles React, Three external)
run('npx vite build --config vite.config.vanilla.ts')

console.log('\n✓ Build complete')
