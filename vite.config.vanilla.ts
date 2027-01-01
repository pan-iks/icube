import { defineConfig, type BuildOptions } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { MODULES } from './vite.modules'

const src = (path: string) => resolve(__dirname, 'src', path)

/** Script-tag builds of modules take these from the main script (see src/vanilla.iife.ts) */
const SHARED: Record<string, string> = {
  react: 'React',
  'react/jsx-runtime': 'jsxRuntime',
  '@react-three/fiber': 'Fiber',
  three: 'THREE',
}
const isApi = (id: string) => /^\.\.\/api$|[\\/]modules[\\/]api(\.ts)?$/.test(id)

function getBuild(mode: string): BuildOptions {
  // icube.vanilla.es.js + modules/<id>.vanilla.es.js, with common chunks
  if (mode === 'es') {
    const modules = MODULES.map((id) => [`modules/${id}.vanilla`, src(`modules/${id}/index.ts`)])
    return {
      lib: {
        entry: { 'icube.vanilla': src('vanilla.ts'), ...Object.fromEntries(modules) },
        formats: ['es'],
        fileName: (_, name) => `${name}.es.js`,
      },
    }
  }
  // icube.iife.js, global ICube
  if (mode === 'iife') {
    return {
      lib: { entry: src('vanilla.iife.ts'), name: 'ICube', formats: ['iife'], fileName: () => 'icube.iife.js' },
    }
  }
  // modules/<id>.iife.js, global e.g. ICubeDaylight
  const id = mode.replace('iife-', '')
  if (!MODULES.includes(id)) throw new Error(`Unknown mode "${mode}": use es, iife or iife-<module>`)
  return {
    lib: {
      entry: src(`modules/${id}/index.ts`),
      name: `ICube${id[0]!.toUpperCase()}${id.slice(1)}`,
      formats: ['iife'],
      fileName: () => `modules/${id}.iife.js`,
    },
    rollupOptions: {
      external: (source) => source in SHARED || isApi(source),
      output: { globals: (source) => `ICube.shared.${SHARED[source] ?? 'api'}` },
    },
  }
}

// Bundles React + R3F + Drei + Three — no CDN/global deps
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Bundled React/ReactDOM CJS internals branch on process.env.NODE_ENV at runtime —
  // statically replace it since `process` doesn't exist in a plain <script> tag.
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: { ...getBuild(mode), sourcemap: true, emptyOutDir: false },
  resolve: {
    alias: {
      '@icube': resolve(__dirname, 'src'),
    },
  },
}))
