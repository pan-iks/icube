import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// IIFE build: bundles React + R3F + Drei + Three — single drop-in script, no CDN/global deps
export default defineConfig({
  plugins: [react()],
  // Bundled React/ReactDOM CJS internals branch on process.env.NODE_ENV at runtime —
  // statically replace it since `process` doesn't exist in a plain <script> tag.
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/vanilla.ts'),
      name: 'ICube',
      formats: ['iife', 'es'],
      fileName: (format) =>
        format === 'iife' ? 'icube.iife.js' : 'icube.vanilla.es.js',
    },
    sourcemap: true,
    emptyOutDir: false,
  },
  resolve: {
    alias: {
      '@icube': resolve(__dirname, 'src'),
    },
  },
})
