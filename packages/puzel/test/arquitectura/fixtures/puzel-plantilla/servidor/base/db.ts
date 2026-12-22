/**
 * Base de datos SQLite. Todo lo que cambia más de una fila va dentro de `transaccion` (todo o nada). Las tablas se crean
 * con `migrar`: cada cambio tiene un nombre y corre una sola vez; nunca se edita uno que ya corrió.
 */
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { config } from './config.ts'

mkdirSync(dirname(config.db), { recursive: true })
export const db = (() => {
  try {
    return new DatabaseSync(config.db)
  } catch (e) {
    throw new Error(`No puedo escribir la base de datos en ${config.db}: revisa que el disco esté conectado a esa carpeta y que la app pueda escribir en él.`, { cause: e })
  }
})()
// busy_timeout va primero: si no, dos copias que parten a la vez chocan al cambiar journal_mode
db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL')
db.exec('CREATE TABLE IF NOT EXISTS migraciones (nombre TEXT PRIMARY KEY, corrida INTEGER NOT NULL)')

type Dato = SQLInputValue | boolean | undefined
const datos = (p: Dato[]) => p.map((x) => (typeof x === 'boolean' ? Number(x) : (x ?? null)))
const listas = new Map<string, ReturnType<DatabaseSync['prepare']>>()
const lista = (sql: string) => {
  let s = listas.get(sql)
  if (!s) listas.set(sql, (s = db.prepare(sql)))
  return s
}
/** Los datos van siempre como parámetros (?), nunca pegados en el texto del SQL. */
export const todos = <T = Record<string, unknown>>(sql: string, ...p: Dato[]) => lista(sql).all(...datos(p)) as T[]
export const uno = <T = Record<string, unknown>>(sql: string, ...p: Dato[]) => lista(sql).get(...datos(p)) as T | undefined
/** Devuelve cuántas filas cambió: sirve para «cambiar solo si sigue en el estado esperado». */
export const correr = (sql: string, ...p: Dato[]) => {
  const r = lista(sql).run(...datos(p))
  return { cambios: Number(r.changes), id: Number(r.lastInsertRowid) }
}

let nivel = 0
/** Todo o nada. La función es síncrona a propósito: no se puede esperar a un servicio externo con la base tomada. */
export function transaccion<T>(f: () => T extends Promise<unknown> ? never : T): T {
  const punto = `p${nivel}`
  db.exec(nivel ? `SAVEPOINT ${punto}` : 'BEGIN IMMEDIATE')
  nivel++
  try {
    const r = f() as T
    if (r instanceof Promise) throw new Error('transaccion() no acepta funciones async: llama a los servicios externos antes o después')
    nivel--
    db.exec(nivel ? `RELEASE ${punto}` : 'COMMIT')
    return r
  } catch (e) {
    if (nivel > 0 && db.isTransaction) {
      nivel = Math.max(0, nivel - 1)
      db.exec(nivel ? `ROLLBACK TO ${punto}; RELEASE ${punto}` : 'ROLLBACK')
    }
    throw e
  }
}
export function migrar(nombre: string, sql: string) {
  if (uno('SELECT 1 FROM migraciones WHERE nombre = ?', nombre)) return
  transaccion(() => {
    db.exec(sql)
    correr('INSERT INTO migraciones VALUES (?, ?)', nombre, Date.now())
  })
}
