/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { BOOK_HEAD_GATE, bookHeadHtml } from './src/lib/book-head'
import { libFetch } from './lib-fetch-plugin'
import { taller } from './taller-plugin'

const reg = fileURLToPath(new URL('../../packages/registry', import.meta.url))

/** Pinta las primeras tarjetas de /book en index.html (ver src/lib/book-head.ts). Sin índice, deja «Cargando…». */
function bookHead(): Plugin {
  let base = '/'
  return {
    name: 'puzel-book-head',
    configResolved: (c) => void (base = c.base),
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!html.includes('<!--puzel-book-head-->') || ctx.path.includes('preview')) return html
        const file = `${reg}/dist/manifest-index.json`
        const head = existsSync(file) ? bookHeadHtml(JSON.parse(readFileSync(file, 'utf8')), { base }) + `<script>${BOOK_HEAD_GATE}</script>` : ''
        return html.replace('<!--puzel-book-head-->', head)
      },
    },
  }
}

export default defineConfig({
  plugins: [
    // el editor pide una letra a otro sitio: Puzel ya la trae, y así funciona sin internet y sin avisarle a nadie
    { name: 'sin-estilos-de-afuera', enforce: 'pre', transform: (code, id) => (/\.css(\?|$)/.test(id) && /@import\s+(url\()?["']?https?:/.test(code) ? { code: code.replace(/@import\s+(url\()?["']?https?:[^;]+;/g, ''), map: null } : null) },
    react(), tailwindcss(), bookHead(), libFetch(reg, fileURLToPath(new URL('.', import.meta.url))), taller(fileURLToPath(new URL('../../packages/puzel/bin/puzel.mjs', import.meta.url)))],
  resolve: {
    alias: [
      // runtime "react-native": los items RN se renderizan con react-native-web
      { find: /^react-native$/, replacement: 'react-native-web' },
      // specs nativas (Flow) de react-native-safe-area-context: en web, un View
      {
        find: /^react-native\/Libraries\/Utilities\/codegenNativeComponent$/,
        replacement: fileURLToPath(new URL('./src/preview/rn-codegen-shim.ts', import.meta.url)),
      },
      // react-native-paper: sus íconos MDI internos se dibujan con lucide (no hay paquete de íconos RN)
      {
        find: /^@react-native-vector-icons\/material-design-icons$/,
        replacement: fileURLToPath(new URL('./src/preview/paper-vector-icons.ts', import.meta.url)),
      },
      { find: /^@reg\/lib\/(.*)$/, replacement: `${reg}/lib/$1` },
      { find: /^@reg\/(.*)$/, replacement: `${reg}/items/$1` },
      { find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) },
    ],
    dedupe: ['react', 'react-dom', 'motion', 'three', '@react-three/fiber', 'react-native-web'],
    // react-native-web: prioriza implementaciones .web.* (convención RN)
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'],
  },
  optimizeDeps: {
    include: [
      'react-native-web',
      // librerías RN del registry (rn-paper, tamagui): se pre-empaquetan al arrancar para no
      // forzar una re-optimización (y recarga) la primera vez que se abre uno de sus items
      '@puzel/registry > react-native-paper',
      '@puzel/registry > tamagui',
      '@puzel/registry > @tamagui/config/v6',
      '@puzel/registry > @tamagui/config/animations-css',
    ],
  },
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
