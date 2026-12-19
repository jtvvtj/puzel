/**
 * Prueba las comprobaciones contra la app de referencia de cada tipo.
 *   tsx test/apps/probar.ts tienda [regla…]            la app buena: todas deben cumplir
 *   tsx test/apps/probar.ts tienda [regla…] --fallas   una falla a propósito por regla: todas deben detectarse
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { correrSonda, correrSondas } from '../../src/comprobar/arnes'
import { SONDAS } from '../../src/comprobar/indice'
import { FALLAS_APRENDIZAJE } from './fallas-aprendizaje'
import { FALLAS_ARCHIVOS } from './fallas-archivos'
import { FALLAS_CELULAR } from './fallas-celular'
import { FALLAS_CHAT } from './fallas-chat'
import { FALLAS_CONTABILIDAD } from './fallas-contabilidad'
import { FALLAS_CONTENIDO } from './fallas-contenido'
import { FALLAS_DELIVERY } from './fallas-delivery'
import { FALLAS_IA } from './fallas-ia'
import { FALLAS_JUEGO } from './fallas-juego'
import { FALLAS_RESERVAS } from './fallas-reservas'
import { FALLAS_SALUD } from './fallas-salud'
import { FALLAS_SUSCRIPCIONES } from './fallas-suscripciones'
import { type Cambio, FALLAS_TIENDA } from './fallas-tienda'
import { FALLAS_VIDEO } from './fallas-video'

const RAIZ = join(import.meta.dirname, '..', '..')
export const FALLAS: Record<string, Record<number, Cambio[]>> = { tienda: FALLAS_TIENDA, aprendizaje: FALLAS_APRENDIZAJE, reservas: FALLAS_RESERVAS, chat: FALLAS_CHAT, suscripciones: FALLAS_SUSCRIPCIONES, contabilidad: FALLAS_CONTABILIDAD, salud: FALLAS_SALUD, archivos: FALLAS_ARCHIVOS, contenido: FALLAS_CONTENIDO, ia: FALLAS_IA, celular: FALLAS_CELULAR, delivery: FALLAS_DELIVERY, juego: FALLAS_JUEGO, video: FALLAS_VIDEO }

/** Arma la app de referencia en una carpeta nueva dentro del paquete (así usa sus dependencias). */
export function armar(tipo: string, cambios: Cambio[] = []): string {
  const base = join(RAIZ, 'test', '.tmp')
  mkdirSync(base, { recursive: true })
  const dir = mkdtempSync(join(base, `${tipo}-`))
  cpSync(join(RAIZ, 'plantillas', 'servidor'), join(dir, 'servidor'), { recursive: true })
  cpSync(join(RAIZ, 'test', 'apps', `${tipo}.ts`), join(dir, 'servidor', 'rutas.ts'))
  const movil = join(RAIZ, 'test', 'apps', `${tipo}-movil`)
  if (existsSync(movil)) cpSync(movil, join(dir, 'movil'), { recursive: true })
  for (const [archivo, de, a] of cambios) {
    const f = join(dir, 'servidor', archivo)
    const antes = readFileSync(f, 'utf8')
    const despues = typeof de === 'string' ? antes.split(de).join(a) : antes.replace(de, a)
    if (antes === despues) throw new Error(`la falla no calza en ${archivo}: ${String(de).slice(0, 80)}`)
    writeFileSync(f, despues)
  }
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: tipo, private: true, type: 'module', scripts: { start: 'node servidor/index.ts' } }))
  return dir
}

/** Corre cada falla y devuelve las que la comprobación no detectó. */
export async function probarFallas(tipo: string, solo: string[] = [], decir: (t: string) => void = () => {}): Promise<string[]> {
  const pendientes = Object.entries(FALLAS[tipo]!).filter(([n]) => !solo.length || solo.includes(n))
  const mal: string[] = []
  const obrero = async () => {
    for (let x = pendientes.shift(); x; x = pendientes.shift()) {
      const [n, cambios] = x
      const r = await correrSonda(Number(n), SONDAS[tipo]![Number(n)]!, armar(tipo, cambios))
      const linea = `${r.estado === 'falta' ? '✔ detectada' : `✖ NO DETECTADA (${r.estado})`} ${n} ${r.detalle}`
      if (r.estado !== 'falta') mal.push(linea)
      decir(linea)
    }
  }
  await Promise.all([1, 2, 3, 4, 5].map(obrero))
  return mal
}

if (process.argv[1]?.endsWith('probar.ts')) {
  const args = process.argv.slice(2)
  const [tipo = 'tienda', ...solo] = args.filter((a) => a !== '--fallas')
  if (args.includes('--fallas')) {
    const mal = await probarFallas(tipo, solo, console.log)
    console.log(mal.length ? `${mal.length} sin detectar` : 'todas detectadas')
  } else {
    const t0 = Date.now()
    const lista = Object.entries(SONDAS[tipo]!).filter(([n]) => (solo.length ? solo.includes(n) : FALLAS[tipo]![Number(n)]))
    const rs = await correrSondas(lista.map(([n, s]) => [Number(n), s]), armar(tipo))
    for (const r of rs) console.log(r.estado === 'cumple' ? '✔' : r.estado === 'falta' ? '✖' : '?', r.regla, `${r.ms} ms`, r.detalle)
    console.log(`${rs.filter((r) => r.estado === 'cumple').length}/${rs.length} en ${Math.round((Date.now() - t0) / 1000)} s`)
  }
}
