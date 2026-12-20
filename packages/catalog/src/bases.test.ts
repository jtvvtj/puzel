import { expect, it } from 'vitest'
import { elegir } from './bases'

const R = { dependencies: { react: '19', next: '16' } }
it('encuentra la app que se puede copiar, y descarta ejemplos y documentación', () => {
  expect(elegir(['app/page.tsx'], { 'package.json': R })).toEqual({ forma: 'next-app', carpeta: '' })
  expect(elegir(['apps/web/src/app/page.tsx', 'apps/docs/app/page.tsx', 'examples/a/app/page.tsx'], { 'package.json': {}, 'apps/docs/package.json': R, 'examples/a/package.json': R, 'apps/web/package.json': { dependencies: { ...R.dependencies, '@x/ui': 'workspace:*' } } })).toEqual({ forma: 'next-app', carpeta: 'apps/web', comparte: true })
  expect(elegir(['pages/index.tsx', 'pages/api/x.ts', 'pages/_app.tsx'], { 'package.json': R })).toEqual({ forma: 'next-pages', carpeta: '' })
  expect(elegir(['client/index.html', 'client/src/App.tsx'], { 'client/package.json': { dependencies: { react: '19' }, devDependencies: { vite: '8' } } })).toEqual({ forma: 'vite-react', carpeta: 'client' })
  expect(elegir(['index.html'], { 'package.json': { dependencies: { react: '19', vite: '8', '@tauri-apps/api': '2' } } })).toBeNull()
  expect(elegir(['a.php'], { 'package.json': {} })).toBeNull()
})
