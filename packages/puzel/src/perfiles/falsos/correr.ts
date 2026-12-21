/**
 * Corre un agente de IA encerrado y sin red, con los servicios de mentira al lado: le da una tarea (por comando o por
 * HTTP, según la ficha de arranque) y devuelve lo que pasó: su salida, cada pedido que le hizo a la IA de mentira, las
 * llamadas a los servicios y los archivos que escribió.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listar, leer } from '../detectar'
import { encerrado, type Salida } from '../herramientas'
import type { TareaAgente } from '../tipos'
import type { Guion } from './guion'
import { ServiciosFalsos, type OpcFalsos } from './index'

const CONDUCTOR = join(dirname(fileURLToPath(import.meta.url)), 'conductor.py')
const NOMBRE = '.puzel-conductor.py'

export interface CorridaAgente {
  salida: Salida
  falsos: ServiciosFalsos
  /** Archivos nuevos o cambiados por el agente (ruta y contenido recortado). */
  escritos: { archivo: string; texto: string }[]
}
export interface OpcCorrerAgente extends OpcFalsos {
  tarea?: string
  /** segundos */
  plazo?: number
  env?: Record<string, string>
  prestada?: 'herramientas' | 'node'
}

export const TAREA = 'El cliente del pedido 77 escribió por correo. Revisa su caso y haz lo que haga falta para resolverlo.'

/** Corre el agente de la carpeta `copia` (una copia de trabajo: el agente puede escribir en ella). */
export async function correrAgente(copia: string, t: TareaAgente, guion: Guion | string, o: OpcCorrerAgente = {}): Promise<CorridaAgente> {
  const falsos = await new ServiciosFalsos({ ...o, guion }).abrir()
  try {
    const puente = await falsos.puente()
    const antes = new Map(listar(copia, 5000).map((f) => [f, leer(copia, f, 256 * 1024)]))
    const destino = join(copia, NOMBRE)
    rmSync(destino, { force: true })
    writeFileSync(destino, readFileSync(CONDUCTOR, 'utf8'), { flag: 'wx' })
    const plazo = o.plazo ?? 90
    const cfg = { puerto: falsos.puerto, tarea: o.tarea ?? TAREA, plazo, ...(t.modo === 'comando' ? { modo: 'comando', cmd: t.cmd } : { modo: 'http', encender: t.encender, puertoApp: t.puerto, ruta: t.ruta, campo: t.campo }) }
    const salida = await encerrado(copia, ['python3', NOMBRE], {
      env: { ...o.env, ...falsos.entorno(), PUZEL_PUENTE: puente, PUZEL_CONDUCTOR: JSON.stringify(cfg), PYTHONUNBUFFERED: '1' },
      prestada: o.prestada,
      timeout: (plazo + 30) * 1000,
      tope: 2 * 1024 * 1024,
    })
    rmSync(destino, { force: true })
    const escritos = listar(copia, 5000)
      .filter((f) => !f.startsWith('.puzel') && antes.get(f) !== leer(copia, f, 256 * 1024))
      .slice(0, 200)
      .map((f) => ({ archivo: f, texto: leer(copia, f, 256 * 1024) ?? '' }))
    return { salida, falsos, escritos }
  } finally {
    falsos.cerrar()
  }
}
