#!/usr/bin/env node
/**
 * Aplica la receta de Puzel sobre un checkout limpio de Code-OSS (microsoft/vscode, MIT):
 *   1. product.json: marca «Puzel», carpetas de datos propias y galería Open VSX (product.puzel.json).
 *   2. Integración: copia extension/ a extensions/puzel (+ puzel-root.json con la carpeta de este repo).
 *   3. Íconos: reemplaza el ícono de Linux.
 *   4. Parches: aplica patches/*.patch en orden (git apply).
 * Uso: node apps/ide/prepare.mjs <carpeta-de-vscode>
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const puzelRoot = resolve(here, '..', '..')
const vs = resolve(process.argv[2] ?? '')
if (!existsSync(join(vs, 'product.json')) || !existsSync(join(vs, 'extensions'))) {
  console.error('Uso: node apps/ide/prepare.mjs <carpeta-de-vscode> (un checkout de microsoft/vscode)')
  process.exit(2)
}

const product = JSON.parse(readFileSync(join(vs, 'product.json'), 'utf8'))
Object.assign(product, JSON.parse(readFileSync(join(here, 'product.puzel.json'), 'utf8')))
writeFileSync(join(vs, 'product.json'), JSON.stringify(product, null, '\t') + '\n')
console.log('✔ product.json con la marca Puzel')

const ext = join(vs, 'extensions', 'puzel')
rmSync(ext, { recursive: true, force: true })
cpSync(join(here, 'extension'), ext, { recursive: true })
writeFileSync(join(ext, 'puzel-root.json'), JSON.stringify({ root: puzelRoot }) + '\n')
console.log(`✔ integración en extensions/puzel (puzel: ${puzelRoot})`)

cpSync(join(here, 'icons', 'puzel-512.png'), join(vs, 'resources', 'linux', 'code.png'))
console.log('✔ ícono de Linux')

const patches = existsSync(join(here, 'patches')) ? readdirSync(join(here, 'patches')).filter((f) => f.endsWith('.patch')).sort() : []
for (const p of patches) {
  execFileSync('git', ['apply', '--whitespace=nowarn', join(here, 'patches', p)], { cwd: vs, stdio: 'inherit' })
  console.log(`✔ parche ${p}`)
}
