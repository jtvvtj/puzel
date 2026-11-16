/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const reg = fileURLToPath(new URL('../../packages/registry', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // runtime "react-native": los items RN se renderizan con react-native-web
      { find: /^react-native$/, replacement: 'react-native-web' },
      { find: /^@reg\/lib\/(.*)$/, replacement: `${reg}/lib/$1` },
      { find: /^@reg\/(.*)$/, replacement: `${reg}/items/$1` },
      { find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) },
    ],
    dedupe: ['react', 'react-dom', 'motion', 'three', '@react-three/fiber', 'react-native-web'],
    // react-native-web: prioriza implementaciones .web.* (convención RN)
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'],
  },
  optimizeDeps: { include: ['react-native-web'] },
  // vitest: los specs de Playwright (e2e/) no son tests unitarios
  test: { exclude: ['**/node_modules/**', '**/.git/**', 'e2e/**'] },
  server: { port: 5173, fs: { allow: ['../..'] } },
  build: {
    target: 'es2022',
    rollupOptions: {
      // Un import roto en un componente vendorizado no debe tumbar todo el build:
      // queda undefined y el smoke lo marca broken (se oculta del libro).
      shimMissingExports: true,
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        preview: fileURLToPath(new URL('./preview.html', import.meta.url)),
      },
    },
  },
})
