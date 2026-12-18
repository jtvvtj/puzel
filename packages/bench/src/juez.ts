/**
 * Juez de las apps completas: levanta la app que dejó el agente y cuenta qué reglas cumple, con las mismas
 * comprobaciones para los dos modos, más las ocultas. Guarda también capturas de sus páginas.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { correrSonda, correrSondas, type Resultado, type Sonda } from '../../puzel/src/comprobar/arnes'
import { SONDAS } from '../../puzel/src/comprobar/indice'
import { OCULTAS } from './ocultas'
import type { Task } from './tasks'

export interface Juicio {
  tipo: string
  arranca: boolean
  cumple: number
  total: number
  reglas: Resultado[]
  ocultas: (Resultado & { nombre: string })[]
}

export async function juzgar(dir: string, task: Task, capturas?: string): Promise<Juicio> {
  const tipo = task.reglas!
  const arranque = await correrSonda(0, async ({ app }) => void (await app()), dir)
  const sondas = Object.entries(SONDAS[tipo]!).map(([n, s]): [number, Sonda] => [Number(n), s])
  const extra = OCULTAS[tipo] ?? []
  if (arranque.estado !== 'cumple') {
    const no = (regla: number): Resultado => ({ regla, estado: 'no_comprobada', detalle: arranque.detalle, ms: 0 })
    return { tipo, arranca: false, cumple: 0, total: sondas.length, reglas: sondas.map(([n]) => no(n)), ocultas: extra.map(([nombre], i) => ({ ...no(i), nombre })) }
  }
  const reglas = await correrSondas(sondas, dir, { aLaVez: 4 })
  const ocultas = (await correrSondas(extra.map(([, s], i) => [i, s]), dir, { aLaVez: 4 })).map((r) => ({ ...r, nombre: extra[r.regla]![0] }))
  if (capturas && task.paginas) {
    mkdirSync(capturas, { recursive: true })
    await correrSonda(0, async ({ app }) => {
      const a = await app()
      const nav = await chromium.launch()
      try {
        for (const [nombre, ruta] of task.paginas!) {
          const p = await nav.newPage({ viewport: { width: 1280, height: 900 } })
          await p.goto(a.url + ruta, { waitUntil: 'networkidle', timeout: 20_000 }).catch(() => {})
          await p.screenshot({ path: join(capturas, `${nombre}.jpg`), fullPage: true, type: 'jpeg', quality: 70 }).catch(() => {})
          await p.close()
        }
      } finally {
        await nav.close()
      }
    }, dir)
  }
  return { tipo, arranca: true, cumple: reglas.filter((r) => r.estado === 'cumple').length, total: reglas.length, reglas, ocultas }
}
