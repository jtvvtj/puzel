/**
 * Versiones de una app: una copia antes y después de cada cambio, para poder volver. Se guardan fuera de la carpeta de la
 * app (el asistente escribe en ella y no debe poder tocarlas). Los datos de la app (pedidos, cuentas) nunca entran: volver
 * a una versión cambia el programa, no lo que la gente ya compró.
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { abiertaDe, carpetaDe } from './abiertas'
import { sinEnlaces } from './comprobar/codigo'

/** quien: «Tú», «Chat», «IA en la terminal», «Afuera»… (vacío en las de antes). archivos: los que cambió esa versión. */
export interface Version { id: string; cuando: string; texto: string; foto: boolean; quien?: string; archivos?: string[] }
const NO = ['node_modules/', '.venv/', 'venv/', '__pycache__/', '.next/', '.turbo/', '/dist/', '/datos/', '/.puzel/tmp/', '/.puzel/vista/', '.env', '.env.*', '!.env.ejemplo', '*.db', '*.db-*', '*.sqlite*', '/.git/', '*.log', '**/.git', '**/.git/**', '']
const base = (raiz: string, id: string) => join(raiz, '.puzel', 'versiones', id)

function git(raiz: string, id: string, args: string[], entrada?: string, aunqueFalle = false) {
  const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.symlinks=false', '-c', 'core.autocrlf=false', '-c', 'gc.auto=0', '-c', 'core.fsmonitor=false', '-c', 'diff.ignoreSubmodules=all', '-c', 'submodule.recurse=false', '-c', 'core.attributesFile=/dev/null', '-c', 'user.name=Puzel', '-c', 'user.email=puzel@localhost', '-c', 'commit.gpgsign=false', ...args], {
    cwd: carpetaDe(raiz, id),
    input: entrada,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_DIR: join(base(raiz, id), 'git'), GIT_WORK_TREE: carpetaDe(raiz, id), GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' } as NodeJS.ProcessEnv,
  })
  if (r.status !== 0 && aunqueFalle) return `\u0000FALLO\u0000${r.stdout}\n${r.stderr}`
  if (r.status !== 0) throw new Error(`No pude guardar la versión: ${(r.stderr || r.error?.message || '').trim().slice(0, 200)}`)
  return r.stdout.trim()
}
const ID = /^[a-f0-9]{40}$/
/**
 * Un repositorio escondido dentro de la app traería su propia configuración, y git la obedecería (puede ejecutar
 * programas). Se mira antes de cada paso en que git lee la carpeta. Tampoco se siguen enlaces.
 */
export function sinRepos(dir: string) {
  const ver = (d: string, rel: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.toLowerCase().replace(/[\u200c\u200d\ufeff]/g, '') === '.git' || /^git~\d+$/i.test(e.name)) {
        if (rel) throw new Error(`Hay un repositorio escondido en la app (${rel}/${e.name}): bórralo para seguir.`)
        continue
      }
      if (e.isDirectory() && !e.isSymbolicLink() && !['node_modules', '.venv', 'venv', '.next'].includes(e.name)) ver(join(d, e.name), rel ? `${rel}/${e.name}` : e.name)
    }
  }
  ver(dir, '')
}

/** Todo menos los datos y las claves, aunque la propia app diga que se ignore. */
const anadir = (raiz: string, id: string) => {
  sinRepos(carpetaDe(raiz, id))
  git(raiz, id, ['add', '-A', ...(abiertaDe(raiz, id) ? [] : ['--force']), '--', '.', ...NO.filter((x) => x && !x.startsWith('!')).map((x) => `:(exclude,glob)${x.startsWith('/') ? x.slice(1).replace(/\/$/, '/**') : x.endsWith('/') ? `**/${x}**` : `**/${x}`}`)])
  // los ejemplos de configuración sí van: no traen claves
  for (const f of ['.env.ejemplo', '.env.example']) if (existsSync(join(raiz, id, f))) git(raiz, id, ['add', '--force', '--', f])
}

/** Guarda cómo está ahora. Si no cambió nada desde la última, devuelve esa. */
export function guardarVersion(raiz: string, id: string, texto: string, fotos?: string, quien = ''): Version {
  sinEnlaces(carpetaDe(raiz, id))
  const b = base(raiz, id)
  if (!existsSync(join(b, 'git'))) {
    mkdirSync(b, { recursive: true })
    git(raiz, id, ['init', '-q'])
    mkdirSync(join(b, 'git', 'info'), { recursive: true })
    writeFileSync(join(b, 'git', 'info', 'exclude'), NO.join('\n'))
  }
  anadir(raiz, id)
  const ultima = versiones(raiz, id)[0]
  if (!ultima || git(raiz, id, ['diff', '--cached', '--name-only', 'HEAD'])) git(raiz, id, ['commit', '-q', '--no-verify', '-F', '-'], `${quien ? `[${quien.replace(/[[\]\s]+/g, ' ').trim().slice(0, 40)}] ` : ''}${texto.replace(/\s+/g, ' ').trim().slice(0, 300) || 'Versión'}`)
  const h = git(raiz, id, ['rev-parse', 'HEAD'])
  for (const t of ['computador', 'celular']) if (fotos && existsSync(join(fotos, `${t}.png`))) copyFileSync(join(fotos, `${t}.png`), join(b, `${h}-${t}.png`))
  return versiones(raiz, id).find((v) => v.id === h)!
}
export function versiones(raiz: string, id: string): Version[] {
  const b = base(raiz, id)
  if (!existsSync(join(b, 'git')) || !readdirSync(join(b, 'git', 'refs', 'heads')).length) return []
  // una sola llamada: cada versión con los archivos que cambió
  return git(raiz, id, ['log', '-100', '--format=%x01%H%x09%cI%x09%s', '--name-only', '-z']).split('\x01').filter(Boolean).map((bloque) => {
    const [cab, ...resto] = bloque.split('\n')
    const [h, cuando, ...t] = cab!.split('\t')
    const sub = t.join(' ').replace(/\0/g, '')
    const q = /^\[([^\]]{1,40})\] (.*)$/.exec(sub)
    const archivos = resto.join('\n').split('\0').map((x) => x.trim()).filter(Boolean)
    return { id: h!, cuando: cuando!, texto: (q ? q[2]! : sub).trim(), foto: existsSync(join(b, `${h}-computador.png`)), ...(q ? { quien: q[1] } : {}), archivos }
  })
}

/**
 * «Deshacer solo este cambio»: quita lo que hizo esa versión y deja lo que vino después, de quien sea. Si algo de después
 * tocó los mismos renglones, no se toca nada y se dice en qué archivos.
 */
export function deshacerSolo(raiz: string, id: string, v: string): { ok: true; version: Version } | { ok: false; choques: string[] } {
  const todas = versiones(raiz, id)
  const de = todas.find((x) => x.id === v)
  if (!ID.test(v) || !de) throw new Error('Esa versión no existe.')
  if (todas.at(-1)?.id === v) throw new Error('Esa es la primera: para dejarla así, usa «Volver a este momento».')
  guardarVersion(raiz, id, 'Antes de deshacer un cambio')
  const r = git(raiz, id, ['revert', '--no-commit', '--no-edit', v], undefined, true)
  if (r.startsWith('\u0000FALLO\u0000')) {
    const choques = git(raiz, id, ['diff', '--name-only', '--diff-filter=U'], undefined, true).split('\n').filter((x) => x && !x.startsWith('\u0000'))
    git(raiz, id, ['revert', '--abort'], undefined, true)
    // por si quedó algo a medias: lo de ahora es la última versión guardada
    git(raiz, id, ['read-tree', '--reset', '-u', 'HEAD'], undefined, true)
    return { ok: false, choques: choques.length ? choques : de.archivos ?? [] }
  }
  const version = guardarVersion(raiz, id, `Deshice: ${de.texto}`, undefined, de.quien ? `deshace a ${de.quien}`.slice(0, 40) : '')
  return { ok: true, version }
}
/** ¿Cambió algo respecto de esa versión? */
export const cambio = (raiz: string, id: string, v: string): boolean => {
  if (!ID.test(v)) return true
  sinEnlaces(carpetaDe(raiz, id))
  anadir(raiz, id)
  return git(raiz, id, ['diff', '--cached', '--name-only', v, '--', '.', ':(exclude).puzel', ':(exclude)opencode.json', ':(exclude).opencode', ':(exclude).mcp.json', ':(exclude).claude']) !== ''
}

/** Qué archivos cambiaron desde la versión anterior a la de ahora, y qué renglones son nuevos en uno. */
export function cambiados(raiz: string, id: string): string[] {
  const v = versiones(raiz, id)[1]
  if (!v) return []
  sinEnlaces(carpetaDe(raiz, id))
  anadir(raiz, id)
  return git(raiz, id, ['diff', '--cached', '--name-only', '-z', v.id]).split('\0').filter(Boolean)
}
export function renglonesNuevos(raiz: string, id: string, ruta: string): [desde: number, cuantos: number][] {
  const v = versiones(raiz, id)[1]
  if (!v) return []
  sinEnlaces(carpetaDe(raiz, id))
  anadir(raiz, id)
  return [...git(raiz, id, ['diff', '--cached', '-U0', v.id, '--', `:(literal)${ruta}`]).matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)].map((m): [number, number] => [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])]).filter(([, n]) => n > 0)
}

/** Deja la app como estaba en esa versión (lo de ahora queda guardado). Dice si cambiaron los paquetes. */
export function volverA(raiz: string, id: string, v: string): { paquetes: boolean } {
  if (!ID.test(v) || !versiones(raiz, id).some((x) => x.id === v)) throw new Error('Esa versión no existe.')
  const de = versiones(raiz, id).find((x) => x.id === v)!
  guardarVersion(raiz, id, 'Antes de volver atrás')
  const antes = readFileSync(join(raiz, id, 'package.json'), 'utf8')
  // el avance y la conversación no vuelven atrás: solo el programa
  const propios = ['taller.json', 'estado.json'].map((f) => join(raiz, id, '.puzel', f)).filter((f) => existsSync(f)).map((f) => [f, readFileSync(f)] as const)
  git(raiz, id, ['read-tree', '--reset', '-u', v])
  for (const [f, t] of propios) writeFileSync(f, t)
  const despues = guardarVersion(raiz, id, `Volví a: ${de.texto}`)
  for (const t of ['computador', 'celular']) if (existsSync(join(base(raiz, id), `${v}-${t}.png`)) && !existsSync(join(base(raiz, id), `${despues.id}-${t}.png`))) copyFileSync(join(base(raiz, id), `${v}-${t}.png`), join(base(raiz, id), `${despues.id}-${t}.png`))
  return { paquetes: readFileSync(join(raiz, id, 'package.json'), 'utf8') !== antes }
}
export function fotoDe(raiz: string, id: string, v: string, en = 'computador'): Buffer | null {
  const f = join(base(raiz, id), `${v}-${en}.png`)
  return ID.test(v) && /^(computador|celular)$/.test(en) && existsSync(f) ? readFileSync(f) : null
}
export const borrarVersiones = (raiz: string, id: string) => rmSync(base(raiz, id), { recursive: true, force: true })
