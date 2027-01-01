import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { MODULES } from '../vite.modules.ts'

const run = (cmd) => {
  console.log(`\n> ${cmd}`)
  execSync(cmd, { stdio: 'inherit' })
}

// Clean dist
rmSync('dist', { recursive: true, force: true })

// 1. React library build (ESM + CJS) + DTS declarations
run('npx vite build --config vite.config.react.ts')

// 2. Vanilla builds (React and Three bundled): ES with modules as further entries, then one
// script-tag file for the core and one per module
for (const mode of ['es', 'iife', ...MODULES.map((id) => `iife-${id}`)]) {
  run(`npx vite build --config vite.config.vanilla.ts --mode ${mode}`)
}

console.log('\n✓ Build complete')
