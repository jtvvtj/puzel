/**
 * Prepara la copia que se ataca: la app entera a una carpeta temporal, sin sus claves (.env), sin sus datos
 * (datos/, *.db, .puzel/tmp) y sin node_modules. Sus paquetes se ponen en la copia: la carpeta de la original,
 * si su lockfile calza, y si no, una instalación limpia encerrada. La app real nunca se toca.
 */
import { spawn } from 'node:child_process'
import { cp } from 'node:fs/promises'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { comando } from '../comprobar/arnes'
import { sinEnlaces } from '../comprobar/codigo'

/** Lo que no pasa a la copia (los filtros de `usarPrueba`, del taller): claves, datos, cachés y paquetes. */
export const NO_PASA = (rel: string): boolean =>
  /^(\.puzel\/tmp(\/|$)|\.git(\/|$)|datos(\/|$)|node_modules$)/.test(rel) ||
  (/^\.env/.test(rel) && !/^\.env\.ejemplo/.test(rel)) ||
  /\.(db|sqlite3?)(-\w+)?$/.test(rel)

const lock = (d: string): string => {
  for (const f of ['package-lock.json', 'pnpm-lock.yaml']) if (existsSync(join(d, f))) return readFileSync(join(d, f), 'utf8')
  return ''
}

/** La copia de la app, lista para encenderse con datos inventados. */
export async function prepararCopia(dirIn: string): Promise<{ carpeta: string; limpiar: () => Promise<void> }> {
  const dir = resolve(dirIn)
  sinEnlaces(dir)
  const carpeta = mkdtempSync(join(tmpdir(), 'puzel-ciber-'))
  // sin bloquear: mientras copia, Puzel sigue respondiendo
  try {
    await cp(dir, carpeta, { recursive: true, filter: (s) => s === dir || !NO_PASA(relative(dir, s)) })
    await ponerPaquetes(dir, carpeta)
  } catch (e) {
    rmSync(carpeta, { recursive: true, force: true })
    throw e
  }
  return {
    carpeta,
    limpiar: async () => {
      rmSync(carpeta, { recursive: true, force: true })
    },
  }
}

/** node_modules de la original (si su lockfile calza con el de la copia) o una instalación encerrada y sin scripts. */
async function ponerPaquetes(original: string, copia: string): Promise<void> {
  const conPaquetes = existsSync(join(copia, 'package.json'))
  const ya = existsSync(join(copia, 'node_modules')) ? readdirSync(join(copia, 'node_modules')).length : 0
  if (!conPaquetes || ya > 0) return
  const nodoOriginal = join(original, 'node_modules')
  if (existsSync(nodoOriginal) && lock(original) === lock(copia) && statSync(nodoOriginal).isDirectory()) {
    await cp(nodoOriginal, join(copia, 'node_modules'), { recursive: true, verbatimSymlinks: true })
    return
  }
  if (!lock(copia)) return // sin lockfile no se instala a ciegas: que lo diga la app al no arrancar
  const [c, a] = comando(copia, ['npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--silent'])
  await new Promise<void>((ok) => {
    const h = spawn(c, a, { cwd: copia, stdio: 'ignore' })
    h.once('error', () => ok())
    h.once('close', () => ok())
  })
}
