/**
 * API de Puzel. Todo es determinista y local: el «cerebro» es el modelo del cliente (Claude, GPT…); Puzel le da
 * ojos (scan), memoria de la biblioteca (find/plan/base) y manos que no gastan tokens (add).
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { addPieces, regenerateCredits, type AddOptions } from './add'
import { AppFinder, type AppRow } from './base'
import { buildIndex, type Manifest } from './build'
import { formatAdd, formatBase, formatFind, formatPiece, formatPlan, formatScan } from './format'
import { APPS_INDEX_PATH, INDEX_PATH, MANIFEST_PATH, REGISTRY_DIR, assertLibrary } from './paths'
import { plan } from './plan'
import { scan } from './scan'
import { Finder, type FindOptions } from './search'
import type { PuzelIndex, Runtime } from './types'

export * from './types'
export { buildIndex } from './build'
export { Finder } from './search'
export { scan } from './scan'
export { plan, slotsFor } from './plan'
export { addPieces } from './add'

function loadIndex(): PuzelIndex {
  if (existsSync(INDEX_PATH)) return JSON.parse(readFileSync(INDEX_PATH, 'utf8')) as PuzelIndex
  assertLibrary()
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest
  return buildIndex(manifest, (rel) => (existsSync(resolve(REGISTRY_DIR, rel)) ? readFileSync(resolve(REGISTRY_DIR, rel), 'utf8') : null))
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
   * Plan + encaje en una sola llamada (menos turnos = menos tokens): propone las piezas y, si el proyecto ya existe,
   * las copia de una vez. En un proyecto nuevo solo planifica (primero hay que crear la base).
   */
  async planAndAddText(request: string, dir: string, o: AddOptions = {}) {
    const { pl, bases, fp } = this.planOf(request, dir)
    const ids = pl.slots.filter((s) => s.pick).map((s) => s.pick!.piece.id)
    if (!fp?.exists || fp.framework === 'none' || !ids.length) return formatPlan(request, pl, bases)
    const r = await addPieces(ids, scan(resolve(dir), this.libraries), o)
    return `${formatPlan(request, pl, bases, { added: true })}\n\n${formatAdd(r, o.write ?? true)}`
  }

  private planOf(request: string, dir?: string) {
    const fp = this.fingerprint(dir)
    const pl = plan(request, this.finder, fp)
    const fresh = !fp || !fp.exists || fp.framework === 'none'
    const bases = fresh ? (this.appFinder()?.find(request, fp, 3) ?? []) : []
    return { pl, bases, fp }
  }

  baseText(request: string, dir?: string, limit = 3) {
    const af = this.appFinder()
    if (!af) return 'El catálogo de apps no está disponible (falta data/apps/index.json).'
    return formatBase(request, af.find(request, this.fingerprint(dir), Math.min(limit, 8)))
  }

  async addText(ids: string[], dir: string, o: AddOptions = {}) {
    const fp = scan(resolve(dir), this.libraries)
    const r = await addPieces(ids, fp, o)
    return formatAdd(r, o.write ?? true)
  }

  /** Regenera CREDITS.md del proyecto (o solo lo muestra con write: false). */
  creditsText(dir: string, o: { write?: boolean } = {}) {
    const md = regenerateCredits(resolve(dir), o)
    return o.write === false ? md : `CREDITS.md actualizado en ${resolve(dir)}.`
  }
}
