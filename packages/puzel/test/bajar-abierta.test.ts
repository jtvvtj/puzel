import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { bajarParaAbrir, nombreCarpeta, type Git } from '../src/bajar-abierta'

const base = mkdtempSync(join(tmpdir(), 'puzel-bajar-'))
afterAll(() => rmSync(base, { recursive: true, force: true }))

/** Un git de mentira: «clona» escribiendo archivos en la carpeta pedida. */
const falso = (llenar: (dir: string) => void, status = 0): { git: Git; pedidos: string[][] } => {
  const pedidos: string[][] = []
  return {
    pedidos,
    git: async (args) => {
      pedidos.push(args)
      const dir = args.at(-1)!
      if (status === 0) {
        mkdirSync(join(dir, '.git', 'hooks'), { recursive: true })
        writeFileSync(join(dir, '.git', 'hooks', 'post-checkout'), '#!/bin/sh\necho hola')
        llenar(dir)
      }
      return { status, stderr: status ? 'fatal: repository not found' : '' }
    },
  }
}

it('baja sin historia, sin ganchos y sin submódulos, a una carpeta con su nombre', async () => {
  const { git, pedidos } = falso((d) => writeFileSync(join(d, 'main.py'), 'print(1)'))
  const dir = await bajarParaAbrir('octo/Mi_App', { base, git })
  expect(dir).toBe(join(base, 'mi-app'))
  expect(readdirSync(dir).sort()).toEqual(['.git', 'main.py'])
  expect(existsSync(join(dir, '.git', 'hooks'))).toBe(false)
  expect(pedidos[0]).toEqual(expect.arrayContaining(['--depth', '1', '--no-recurse-submodules', '--template=', 'https://github.com/octo/Mi_App.git']))
  // otra vez: no pisa la que ya está
  expect(await bajarParaAbrir('octo/Mi_App', { base, git })).toBe(join(base, 'mi-app-2'))
})

it('no deja nada si trae enlaces, si es muy grande o si no existe', async () => {
  const conEnlace = falso((d) => symlinkSync('/etc', join(d, 'afuera')))
  await expect(bajarParaAbrir('octo/enlaces', { base, git: conEnlace.git })).rejects.toThrow(/enlaces/)
  const grande = falso((d) => writeFileSync(join(d, 'gordo.bin'), Buffer.alloc(4096)))
  await expect(bajarParaAbrir('octo/gorda', { base, git: grande.git, tope: 1000 })).rejects.toThrow(/demasiado grande/)
  await expect(bajarParaAbrir('octo/no-esta', { base, git: falso(() => {}, 128).git })).rejects.toThrow(/ya no está/)
  expect(readdirSync(base).filter((x) => x.startsWith('.bajando'))).toEqual([])
  expect(existsSync(join(base, 'enlaces'))).toBe(false)
})

it('solo direcciones de GitHub de verdad', async () => {
  for (const r of ['../x', 'a/../../b', 'a', 'a/b/c', '-x/y', 'a/b c', '']) await expect(bajarParaAbrir(r, { base, git: falso(() => {}).git })).rejects.toThrow(/dirección/)
  expect(nombreCarpeta('x/Ghidra.Pro')).toBe('ghidra-pro')
})
