/**
 * Carpeta de caché de los importers. Lo que queda aquí termina copiado en el registry, así que tiene que ser
 * privada del usuario: nada de una carpeta con nombre fijo en /tmp, donde otro usuario del equipo podría dejar
 * archivos antes. Orden: `$PUZEL_IMPORT_CACHE` (o `$TGH_IMPORT_CACHE`, el nombre de antes) y, por defecto,
 * `$XDG_CACHE_HOME/puzel-import` (o `~/.cache/puzel-import`). Se crea con permisos 0700 y, si ya existía, se
 * comprueba que sea una carpeta de verdad (no un enlace), del usuario actual y sin permisos para grupo ni otros.
 */
import { lstatSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

type Env = Record<string, string | undefined>

/** Carpeta base elegida a mano por variable de entorno (undefined si no hay). */
export const baseCacheElegida = (env: Env = process.env) => env.PUZEL_IMPORT_CACHE || env.TGH_IMPORT_CACHE || undefined

/** Comprueba que `dir` sea una carpeta privada del usuario actual; si no, lanza un error que dice cómo arreglarlo. */
export function comprobarPrivada(dir: string, uid: number | undefined = process.getuid?.()): void {
  const st = lstatSync(dir)
  if (!st.isDirectory()) throw new Error(`La caché de importación ${dir} no es una carpeta (¿un enlace?): bórrala o usa otra con PUZEL_IMPORT_CACHE.`)
  if (uid === undefined) return // Windows: sin dueño ni permisos al estilo Unix
  if (st.uid !== uid) throw new Error(`La caché de importación ${dir} es de otro usuario (uid ${st.uid}): no se usa. Bórrala o usa otra con PUZEL_IMPORT_CACHE.`)
  if ((st.mode & 0o077) !== 0) throw new Error(`La caché de importación ${dir} la pueden tocar otros usuarios (permisos ${(st.mode & 0o777).toString(8)}): corre chmod 700 "${dir}" o usa otra con PUZEL_IMPORT_CACHE.`)
}

/** Carpeta privada `<base>/<nombre>`, creada si falta y comprobada. */
export function carpetaCache(nombre: string, env: Env = process.env): string {
  const base = baseCacheElegida(env) ?? join(env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'puzel-import')
  const dir = join(base, nombre)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  comprobarPrivada(dir)
  return dir
}
