// Builds a self-contained, preview-mode copy for sharing as a Claude artifact.
// npm run build:artifact  ->  dist-artifact/
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  root: resolve(import.meta.dirname, 'artifact'),
  publicDir: resolve(import.meta.dirname, 'public'),
  base: './',
  
  define: {
    'import.meta.env.VITE_MEMBERS_PREVIEW': JSON.stringify('1'),
    'import.meta.env.VITE_MEMORY_ROUTER': JSON.stringify('1'),
  },
  build: { outDir: resolve(import.meta.dirname, 'dist-artifact'), emptyOutDir: true, assetsInlineLimit: 0 },
})
