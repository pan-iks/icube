import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Dev server for the playground
export default defineConfig({
  plugins: [react()],
  root: 'playground',
  resolve: {
    alias: {
      '@icube': resolve(__dirname, 'src'),
    },
  },
})
