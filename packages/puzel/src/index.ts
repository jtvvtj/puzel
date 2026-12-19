/**
 * API de Puzel. Todo es determinista y local: el «cerebro» es el modelo del cliente (Claude, GPT…); Puzel le da
 * ojos (scan), memoria de la biblioteca (find/plan/base) y manos que no gastan tokens (add).
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { addPieces, regenerateCredits, type AddOptions, type AddResult } from './add'
import { mergeRanuras, readEstado, updateEstado, type Ranura } from './estado'
import { analyze, formatAnalisis, type Analisis, type AnalyzeOptions } from './analyze'
import { buildMap, type PuzzleMap } from './map'
import { renderMap, type ViewOptions } from './map-view'
import { formatInfra, loadInfraData, mcpSetup, recommend, writeGuias } from './infra'
import { installDeps } from './install'
import { AppFinder, type AppRow } from './base'
import { buildIndex, type Manifest } from './build'
import { formatAdd, formatBase, formatFind, formatPiece, formatPlan, formatScan } from './format'
import { APPS_INDEX_PATH, INDEX_PATH, MANIFEST_PATH, REGISTRY_DIR, assertLibrary } from './paths'
import { plan, slotsFor, wantsRouter, type Plan } from './plan'
import { comprobar, formatComprobacion, listaReglas, pideServidor, tablaReglas } from './reglas'
import { apartarPlantilla, GUIA_SERVIDOR, ponerServidor, plantillaSinTocar } from './servidor'
import { scan } from './scan'
import { Finder, type FindOptions } from './search'
import type { PuzelIndex, Runtime } from './types'

export * from './types'
export { buildIndex } from './build'
export { Finder } from './search'
export { scan } from './scan'
export { plan, slotsFor } from './plan'
export { addPieces } from './add'
export { buildMap, type PuzzleMap, type MapSlot } from './map'
export { renderMap } from './map-view'

function loadIndex(): PuzelIndex {
  if (existsSync(INDEX_PATH)) return JSON.parse(readFileSync(INDEX_PATH, 'utf8')) as PuzelIndex
  assertLibrary()
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest
  return buildIndex(manifest, (rel) => (existsSync(resolve(REGISTRY_DIR, rel)) ? readFileSync(resolve(REGISTRY_DIR, rel), 'utf8') : null))
}

export interface FinishOptions extends AddOptions {
  /** instalar dependencias y comprobar que compila (por defecto sí, salvo con write: false) */
  install?: boolean
  /** para tests */
  installer?: typeof installDeps
}

export class Puzel {
  readonly finder: Finder
  private apps: AppFinder | null = null
  private readonly libraries: Set<string>

  constructor(readonly index: PuzelIndex = loadIndex()) {
    this.finder = new Finder(index)
    this.libraries = new Set(index.pieces.map((p) => p.library))
  }

  private appFinder(): AppFinder | null {
    if (this.apps) return this.apps
    if (!existsSync(APPS_INDEX_PATH)) return null
    const rows = (JSON.parse(readFileSync(APPS_INDEX_PATH, 'utf8')) as { rows: AppRow[] }).rows
    this.apps = new AppFinder(rows)
    return this.apps
  }

  fingerprint(dir?: string) {
    return dir ? scan(resolve(dir), this.libraries) : null
  }

  scanText(dir: string) {
    return formatScan(scan(resolve(dir), this.libraries))
  }

  findText(query: string, o: { dir?: string; runtime?: Runtime; category?: string; limit?: number; allowRestricted?: boolean } = {}) {
    const opts: FindOptions = {
      project: this.fingerprint(o.dir),
      runtime: o.runtime,
      categories: o.category ? [o.category] : undefined,
      limit: Math.min(o.limit ?? 8, 20),
      licenses: o.allowRestricted ? ['permissive', 'attribution', 'restricted'] : undefined,
    }
    return formatFind(query, this.finder.find(query, opts))
  }

  showText(id: string) {
    const p = this.finder.byId.get(id)
    return p ? formatPiece(p) : `No existe la pieza «${id}». Busca con puzel_find.`
  }

  planText(request: string, dir?: string) {
    const { pl, bases } = this.planOf(request, dir)
    return formatPlan(request, pl, bases)
  }

  /**
   * Plan + base en una sola llamada. En una carpeta sin proyecto (web) crea la base configurada, instala y compila
   * aquí mismo (el agente recibe solo «compila» o los errores, no la salida de npm ni de tsc). Las piezas NO se
   * encajan: el plan trae tamaño y uso de cada una y el agente encaja con puzel_add solo las que va a usar (instalar
   * todo hacía copiar miles de líneas que luego reescribía a mano).
   */
  async planAndAddText(request: string, dir: string, o: FinishOptions = {}) {
    const servidor = pideServidor(request)
    // un proyecto recién creado con la plantilla de Vite cuenta como carpeta vacía: la base ya resuelve lo difícil
    const aparte = servidor && (o.write ?? true) && plantillaSinTocar(resolve(dir))
    if (aparte) apartarPlantilla(resolve(dir))
    const { pl, bases, fp } = this.planOf(request, dir)
    const picks = pl.slots.filter((s) => s.pick).map((s) => s.pick!.piece)
    if (!fp || (!picks.length && !servidor)) return formatPlan(request, pl, bases)
    const fresh = !fp.exists || fp.framework === 'none'
    // la base que arma Puzel es web (Vite): para apps nativas (Expo) el agente crea el proyecto
    if (fresh && !servidor && picks.some((p) => p.runtime !== 'web')) return formatPlan(request, pl, bases)
    // el pedido y sus ranuras quedan guardados: `puzel mapa` muestra luego qué falta y qué cambió
    const save = () => {
      if ((o.write ?? true) && existsSync(resolve(dir))) this.savePedido(resolve(dir), request, ranurasOf(request, pl))
    }
    if (!fresh) {
      save()
      return formatPlan(request, pl, [], { base: true }) + (servidor ? `\n\n${await listaReglas(request, existsSync(resolve(dir, 'servidor', 'base')))}` : '')
    }
    const r = await addPieces([], fp, { ...o, scaffold: true, router: servidor || wantsRouter(request, pl.blueprints) })
    save()
    if (servidor && (o.write ?? true)) r.written.push(...ponerServidor(resolve(dir)))
    const listo = `${formatPlan(request, pl, [], { base: true })}\n\n${await this.finish(r, resolve(dir), o)}`
    return servidor ? `${aparte ? 'Aparté la plantilla de Vite que había (quedó en .puzel/antes) y puse la base de Puzel: trabaja sobre estos archivos.\n\n' : ''}${listo}\n\n${GUIA_SERVIDOR()}\n${await listaReglas(request, true)}` : listo
  }

  /** Instala lo que falte y comprueba que compile (escalón 0 de fit: reglas, 0 tokens). */
  private async finish(r: AddResult, dir: string, o: FinishOptions) {
    const wrote = o.write ?? true
    if (!wrote || o.install === false || (!r.scaffolded && !r.installPkgs.length && !r.written.length)) return formatAdd(r, wrote)
    let install: string | undefined
    if (r.scaffolded || r.installPkgs.length) {
      const res = (o.installer ?? installDeps)(dir, r.scaffolded ? null : r.installPkgs)
      install = res.summary
      if (!res.ok) return formatAdd(r, wrote, { install })
    }
    const { fit, formatFit } = await import('./fit')
    return formatAdd(r, wrote, { install, fit: formatFit(fit(dir, { maxLevel: 0 })) })
  }

  private planOf(request: string, dir?: string) {
    const fp = this.fingerprint(dir)
    // con servidor, la base es web aunque el pedido nombre el celular (avisos, una app aparte): antes proponía piezas de
    // React Native y no ponía la base
    const pl = plan(request, this.finder, fp, pideServidor(request) ? { runtime: 'web' } : {})
    const fresh = !fp || !fp.exists || fp.framework === 'none'
    const bases = fresh ? (this.appFinder()?.find(request, fp, 3) ?? []) : []
    return { pl, bases, fp }
  }

  /** Guarda (suma) el pedido y sus ranuras en .puzel/estado.json. */
  private savePedido(dir: string, request: string, ranuras: Ranura[]) {
    updateEstado(dir, (e) => {
      if (!e.pedidos.includes(request)) e.pedidos.push(request)
      mergeRanuras(e, ranuras)
    })
  }

  /** El puzzle del proyecto. Con pedido, primero suma sus ranuras (no instala nada). */
  map(dir: string, o: { request?: string; typecheck?: (dir: string) => { length: number } | null } = {}): PuzzleMap {
    const d = resolve(dir)
    if (o.request) {
      if (!existsSync(d)) throw new Error(`No existe la carpeta ${d}.`)
      const ranuras = ranurasOf(o.request)
      if (!ranuras.length) throw new Error(`No reconocí piezas en «${o.request}». Nombra las partes (p. ej. «landing con precios, login y panel con tabla»).`)
      this.savePedido(d, o.request, ranuras)
    }
    return buildMap(d, this.finder, this.libraries, { typecheck: o.typecheck })
  }

  mapText(dir: string, o: Parameters<Puzel['map']>[1] & ViewOptions = {}) {
    return renderMap(this.map(dir, o), o)
  }

  /** Qué piezas componen un proyecto existente, sus huecos, las que tienen problemas y qué le falta. Solo recomienda. */
  analyze(dir: string, o: AnalyzeOptions = {}): Analisis {
    const d = resolve(dir)
    if (!existsSync(d)) throw new Error(`No existe la carpeta ${d}.`)
    return analyze(d, this.finder, this.libraries, o)
  }

  analyzeText(dir: string, o: AnalyzeOptions & { all?: boolean } = {}) {
    return formatAnalisis(this.analyze(dir, o), o)
  }

  /** Reglas de calidad: la lista corta para construir, o (comprobar) qué falla de verdad, de a 4. */
  async reglasText(dir: string, o: { request?: string; comprobar?: boolean; solo?: number[]; todas?: boolean } = {}) {
    const d = resolve(dir)
    if (o.request && existsSync(d)) this.savePedido(d, o.request, ranurasOf(o.request))
    const est = readEstado(d)
    const pedido = o.request ?? est?.pedidos.join('\n') ?? ''
    if (!pedido) return 'Dime qué hace la app (request) para saber qué reglas le tocan.'
    if (o.comprobar) return formatComprobacion(await comprobar(d, pedido, o.solo), est?.reglas, o)
    return o.todas ? tablaReglas(pedido, est?.reglas) : listaReglas(pedido, existsSync(resolve(d, 'servidor', 'base')))
  }

  /** Dónde publicar la app: arquetipos del catálogo, precio con sus servicios reales y MCP de cada pieza. */
  infraText(dir: string, mcpFor?: 'claude' | 'opencode' | 'codex', o: { guia?: boolean; opcion?: number } = {}) {
    const d = resolve(dir)
    const data = loadInfraData()
    const res = recommend(d, data)
    let txt = formatInfra(d, data, res)
    const ids = res.picks[0]?.mcp ?? []
    if (mcpFor && ids.length) txt += `\n\nConectar los MCP de la opción 1 a ${mcpFor}:\n${mcpSetup(ids, data, mcpFor).lines.join('\n')}`
    if (o.guia) {
      // tareas para un agente que maneja el computador, para lo que no tiene MCP (se escriben en .puzel/activar/)
      const g = writeGuias(d, data, res, o.opcion ?? 1)
      txt += g.files.length ? `\n\nGuías escritas (opción ${o.opcion ?? 1}): ${g.files.join(', ')}` : '\n\nNo hace falta guía: lo de esta opción tiene MCP o viene en el hosting.'
      if (g.saltadas.length) txt += `\nSin guía: ${g.saltadas.join('; ')}`
    }
    return txt
  }

  baseText(request: string, dir?: string, limit = 3) {
    const af = this.appFinder()
    if (!af) return 'El catálogo de apps no está disponible (falta data/apps/index.json).'
    return formatBase(request, af.find(request, this.fingerprint(dir), Math.min(limit, 8)))
  }

  async addText(ids: string[], dir: string, o: FinishOptions = {}) {
    const fp = scan(resolve(dir), this.libraries)
    const r = await addPieces(ids, fp, o)
    return this.finish(r, resolve(dir), o)
  }

  /** Regenera CREDITS.md del proyecto (o solo lo muestra con write: false). */
  creditsText(dir: string, o: { write?: boolean } = {}) {
    const md = regenerateCredits(resolve(dir), o)
    return o.write === false ? md : `CREDITS.md actualizado en ${resolve(dir)}.`
  }
}

/** Ranuras del pedido (también las que el plan saltó por existir ya); la pieza elegida solo si quedó encajada. */
function ranurasOf(request: string, pl?: Plan, added = new Set<string>()): Ranura[] {
  const picked = new Map(pl?.slots.map((s) => [s.slot.id, s.pick?.piece.id]))
  return slotsFor(request).map(({ slot, blueprint }) => {
    const id = picked.get(slot.id)
    return { id: slot.id, label: slot.label, plano: blueprint, pieza: id && added.has(id) ? id : null, query: slot.query, ...(slot.categories ? { categories: slot.categories } : {}) }
  })
}
