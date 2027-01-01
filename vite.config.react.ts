import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'
import { MODULES } from './vite.modules'

// Library build: ESM + CJS, peers externalized
export default defineConfig({
  plugins: [
    react(),
    dts({
      include: ['src'],
      exclude: ['src/vanilla.iife.ts', 'playground'],
      tsconfigPath: './tsconfig.build.json',
      outDirs: 'dist/types',
    }),
  ],
  build: {
    lib: {
      // One build for all entries, so that modules share the store context with the core
      entry: {
        icube: resolve(__dirname, 'src/index.ts'),
        ...Object.fromEntries(MODULES.map((id) => [`modules/${id}`, resolve(__dirname, `src/modules/${id}/index.ts`)])),
      },
      name: 'ICube',
      formats: ['es', 'cjs'],
      // .cjs, not .cjs.js: the package has "type": "module", so Node would read .js as ESM
      fileName: (format, name) => (format === 'es' ? `${name}.es.js` : `${name}.cjs`),
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'three',
        '@react-three/fiber',
        '@react-three/drei',
        '@react-three/postprocessing',
      ],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          three: 'THREE',
          '@react-three/fiber': 'ReactThreeFiber',
          '@react-three/drei': 'Drei',
          '@react-three/postprocessing': 'ReactPostprocessing',
        },
      },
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
