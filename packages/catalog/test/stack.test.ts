import { describe, expect, it } from 'vitest'
import { depsFromPackageJson, detectCategories, detectKind, detectPlatforms, detectStack, type Signals } from '../src/stack'
import { extractRepoLinks } from '../src/markdown'
import { parseGithubRepo, repoId } from '../src/github'
import { detectPackageManager } from '../src/pm'

describe('detectStack', () => {
  it('Next.js + Tailwind + Prisma desde package.json', () => {
    const deps = depsFromPackageJson(JSON.stringify({ dependencies: { next: '15', react: '19', '@prisma/client': '6' }, devDependencies: { tailwindcss: '4', typescript: '5' } }))
    const s = detectStack({ name: 'app', deps, rootFiles: ['package.json', 'next.config.ts', 'prisma'] })
    expect(s).toEqual(expect.arrayContaining(['nextjs', 'react', 'prisma', 'tailwind', 'typescript']))
    expect(s).not.toContain('vue')
  })
  it('Expo implica React Native y React', () => {
    const s = detectStack({ name: 'mobile', deps: ['expo', 'expo-router'], rootFiles: ['app.json', 'package.json'] })
    expect(s).toEqual(expect.arrayContaining(['expo', 'react-native', 'react']))
  })
  it('Flutter por pubspec.yaml y Dart', () => {
    expect(detectStack({ name: 'x', rootFiles: ['pubspec.yaml', 'lib'], primaryLanguage: 'Dart' })).toContain('flutter')
  })
  it('Django por manage.py; Laravel por artisan; Docker por compose', () => {
    expect(detectStack({ name: 'x', rootFiles: ['manage.py', 'requirements.txt'] })).toContain('django')
    expect(detectStack({ name: 'x', rootFiles: ['artisan', 'composer.json'] })).toContain('laravel')
    expect(detectStack({ name: 'x', rootFiles: ['docker-compose.yml'] })).toContain('docker')
  })
  it('topics cuentan aunque no haya package.json', () => {
    expect(detectStack({ name: 'x', topics: ['sveltekit', 'supabase'] })).toEqual(expect.arrayContaining(['sveltekit', 'svelte', 'supabase']))
  })
  it('no usa el texto libre cuando hay estructura (evita "alternativa a Firebase")', () => {
    const s = detectStack({ name: 'x', description: 'Open source Firebase alternative', deps: ['express'], rootFiles: ['package.json'] })
    expect(s).toContain('express')
    expect(s).not.toContain('firebase')
  })
  it('sí usa el texto en monorepos (package.json raíz sin el framework)', () => {
    const s = detectStack({ name: 'x', description: 'Built with Next.js and Supabase', deps: ['turbo'], rootFiles: ['apps', 'packages', 'turbo.json', 'package.json'] })
    expect(s).toEqual(expect.arrayContaining(['nextjs', 'supabase']))
  })
  it('Go/Rust solo si son el lenguaje principal', () => {
    expect(detectStack({ name: 'x', primaryLanguage: 'TypeScript', languages: ['TypeScript', 'Go'] })).not.toContain('go')
    expect(detectStack({ name: 'x', primaryLanguage: 'Go', languages: ['Go'] })).toContain('go')
  })
  it('package.json inválido → lista vacía, ausente → null', () => {
    expect(depsFromPackageJson('{oops')).toEqual([])
    expect(depsFromPackageJson(null)).toBeNull()
  })
})

describe('detectKind', () => {
  const k = (s: Partial<Signals>) => detectKind({ name: 'x', ...s })
  it('template por isTemplate o topic', () => {
    expect(k({ isTemplate: true })).toBe('template')
    expect(k({ topics: ['nextjs-template'] })).toBe('template')
  })
  it('boilerplate gana a template', () => expect(k({ isTemplate: true, topics: ['saas-boilerplate'] })).toBe('boilerplate'))
  it('example por fuente realworld/todomvc', () => expect(k({ sources: ['realworld'] })).toBe('example'))
  it('app por defecto; self-hosted no se degrada a example', () => {
    expect(k({ description: 'A self-hosted photo manager' })).toBe('app')
    expect(k({ description: 'demo app', sources: ['awesome-selfhosted'] })).toBe('app')
  })
})

describe('detectPlatforms', () => {
  it('React Native → iOS + Android (sin web salvo señal)', () => {
    const sig = { name: 'x' }
    expect(detectPlatforms(sig, ['react-native', 'react'])).toEqual(['ios', 'android'])
  })
  it('Expo con react-native-web → también web', () => {
    expect(detectPlatforms({ name: 'x', topics: ['react-native-web'] }, ['expo', 'react-native', 'react'])).toEqual(['web', 'ios', 'android'])
  })
  it('Electron/Tauri → desktop; self-hosted → web + server', () => {
    expect(detectPlatforms({ name: 'x' }, ['electron'])).toContain('desktop')
    expect(detectPlatforms({ name: 'x', sources: ['awesome-selfhosted'] }, ['go'])).toEqual(['web', 'server'])
  })
  it('Next.js → web', () => expect(detectPlatforms({ name: 'x' }, ['nextjs', 'react'])).toEqual(['web']))
})

describe('detectCategories', () => {
  it('detecta varias categorías por los temas, no por la descripción', () => {
    const c = detectCategories({ name: 'acme-saas-starter', description: 'SaaS starter with Stripe billing and an admin dashboard', topics: ['nextjs', 'saas-boilerplate', 'admin-dashboard'] })
    expect(c).toEqual(expect.arrayContaining(['saas', 'dashboard']))
    expect(detectCategories({ name: 'my-blog', description: 'A blog with image gallery and logs', topics: ['nextjs'] })).toEqual([])
  })
})

describe('utilidades', () => {
  it('parseGithubRepo', () => {
    expect(parseGithubRepo('https://github.com/vercel/next.js')).toBe('vercel/next.js')
    expect(parseGithubRepo('https://github.com/a/b.git')).toBe('a/b')
    expect(parseGithubRepo('https://github.com/a/b/tree/main/x')).toBe('a/b')
    expect(parseGithubRepo('https://github.com/topics/react')).toBeNull()
    expect(parseGithubRepo('https://gitlab.com/a/b')).toBeNull()
    expect(repoId('Owner/Repo.JS')).toBe('owner__repo.js')
  })
  it('extractRepoLinks respeta secciones', () => {
    const md = `# Lista\n## Libs\n- [x](https://github.com/a/lib)\n## Open Source Apps\n- [y](https://github.com/b/app) y [z](https://github.com/c/app2)\n### Sub\n- https://github.com/d/sub\n## Learning\n- [w](https://github.com/e/learn)`
    expect(extractRepoLinks(md, /open source apps/i).sort()).toEqual(['b/app', 'c/app2', 'd/sub'])
    expect(extractRepoLinks(md).length).toBe(5)
  })
  it('detectPackageManager', () => {
    expect(detectPackageManager(['pnpm-lock.yaml', 'package.json'], null)).toBe('pnpm')
    expect(detectPackageManager(['yarn.lock', 'package.json'], { packageManager: 'pnpm@9.0.0' })).toBe('pnpm')
    expect(detectPackageManager(['bun.lock'], null)).toBe('bun')
    expect(detectPackageManager(['package.json'], null)).toBe('npm')
    expect(detectPackageManager(['go.mod'], null)).toBe('none')
  })
})
