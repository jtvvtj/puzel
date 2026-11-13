import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const reg = fileURLToPath(new URL('../../packages/registry', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^@reg\/lib\/(.*)$/, replacement: `${reg}/lib/$1` },
      { find: /^@reg\/(.*)$/, replacement: `${reg}/items/$1` },
      { find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) },
    ],
    dedupe: ['react', 'react-dom', 'motion', 'three', '@react-three/fiber'],
  },
  server: { port: 5173, fs: { allow: ['../..'] } },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        preview: fileURLToPath(new URL('./preview.html', import.meta.url)),
      },
    },
  },
})
