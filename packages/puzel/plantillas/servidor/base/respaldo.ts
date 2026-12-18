/** Respaldo diario de la base (se guardan los últimos 14) y restauración: `npm run restaurar -- <archivo>`. */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { cada } from './cola.ts'
import { config } from './config.ts'
import { db } from './db.ts'
import { registro } from './registro.ts'

export const carpetaRespaldos = join(dirname(config.db), 'respaldos')
const revisar = (archivo: string) => {
  const b = new DatabaseSync(archivo, { readOnly: true })
  try {
    return Object.values(b.prepare('PRAGMA integrity_check').get()!)[0] === 'ok'
  } finally {
    b.close()
  }
}
export function respaldar(): string {
  mkdirSync(carpetaRespaldos, { recursive: true })
  const archivo = join(carpetaRespaldos, `${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
  db.prepare('VACUUM INTO ?').run(archivo)
  if (!revisar(archivo)) throw new Error('el respaldo quedó dañado')
  for (const viejo of readdirSync(carpetaRespaldos).filter((f) => f.endsWith('.db')).sort().slice(0, -14)) rmSync(join(carpetaRespaldos, viejo))
  registro.info('respaldo_listo', { archivo })
  return archivo
}
export function restaurar(archivo: string) {
  if (!existsSync(archivo) || !revisar(archivo)) throw new Error(`${archivo} no es un respaldo sano`)
  db.close()
  if (existsSync(config.db)) copyFileSync(config.db, `${config.db}.antes-de-restaurar`)
  for (const x of ['-wal', '-shm']) rmSync(config.db + x, { force: true })
  copyFileSync(archivo, config.db)
}
export const programarRespaldos = () => cada(86_400, 'respaldo', () => void respaldar())
if (process.argv[1]?.endsWith('respaldo.ts')) {
  const [orden, archivo] = process.argv.slice(2)
  if (orden === 'restaurar' && archivo) restaurar(archivo)
  else console.log(respaldar())
  process.exit(0)
}
