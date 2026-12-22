/**
 * `resumenReglas`: las reglas que le tocan a una app (reglas.ts), agregadas por los 7 grupos de la pantalla y con
 * las propias de su tipo. Usa el estado guardado si es fresco (la huella del código calza) y si no, corre `comprobar`.
 * Los grupos reales de data/reglas/reglas.json se reparten en los 7 de la pantalla con GRUPO_UI; los del tipo de app
 * no van en grupos: se ven en `propias` («Reglas propias de una tienda»).
 */
import { existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readEstado, type EstadoRegla } from '../estado'
import { t as tr, type Idioma } from '../idioma'
import { GUIAS } from '../comprobar/guias'
import { huella } from '../comprobar/codigo'
import { aplicables, comprobar, rasgosDe, reglas, sondasDe, tipoDe, TIPOS, type Regla } from '../reglas'
import type { GrupoReglas, ReglaPropia, ResumenReglas } from './tipos'
import { textoPrueba, textoRegla } from '../textos-reglas'

/** El grupo de la pantalla para cada grupo real de data/reglas/reglas.json. */
export const GRUPO_UI: Record<string, string> = {
  cuentas: 'cuentas',
  ataques: 'entradas',
  // la experiencia de los formularios (errores en el campo, no perder lo escrito) es parte de las entradas
  experiencia: 'entradas',
  secretos: 'secretos',
  permisos: 'permisos',
  // topes, idempotencia y colas: todo lo que acota y ordena lo que el servidor hace
  api: 'api',
  datos: 'api',
  externos: 'api',
  tareas: 'api',
  pagos: 'api',
  privacidad: 'privacidad',
  // la propuesta nueva: caché que no guarda sesiones, no llevarse todo, y pruebas que avisen de verdad
  velocidad: 'cache',
  operacion: 'cache',
}

/** Los 7 grupos de la pantalla, en orden. */
export const GRUPOS_PANTALLA = ['cuentas', 'entradas', 'secretos', 'permisos', 'api', 'privacidad', 'cache'] as const
export const esGeneral = (grupo: string): boolean => Object.hasOwn(GRUPO_UI, grupo)

const tonoDe = (e: EstadoRegla | undefined): 'ok' | 'mal' | 'mano' => (e?.estado === 'cumple' ? 'ok' : e?.estado === 'falta' ? 'mal' : 'mano')

/** El tipo de app, dicho como la persona: «una tienda», «una app con IA», … */
export function nombreTipoDe(tipo: string | null, idioma?: Idioma): string | null {
  if (!tipo) return null
  return tr(`ciber.tipo.${TIPOS.includes(tipo as never) ? tipo : 'otra'}`, undefined, idioma)
}

/** Las carpetas que se comprueban ahora, y las que ya se comprobaron con ese código (para no repetir sin fin si algo no deja resultado). */
const andan = new Set<string>()
const intentadas = new Set<string>()

export async function resumenReglas(dirIn: string, o: { idioma?: Idioma; refrescar?: boolean; /** en vez de esperar: comprueba aparte y contesta con lo guardado (null: no comprueba) */ aparte?: ((comprobar: () => Promise<unknown>) => Promise<unknown>) | null } = {}): Promise<ResumenReglas> {
  const dir = resolve(dirIn)
  const texto = readEstado(dir)?.pedidos.join('\n') ?? ''
  const rasgos = rasgosDe(texto)
  const tipo = tipoDe(texto)
  const sondas = await sondasDe(tipo)
  const todas = reglas()
  // las generales que le tocan (aplicables) y TODAS las del tipo de app (las que no aplican: «no aplican»)
  const generales = aplicables(rasgos).filter((r) => esGeneral(r.grupo))
  const deTipo = tipo ? todas.filter((r) => r.grupo === tipo) : []
  const propiasTodas = deTipo.filter((r) => r.cuando.some((k) => rasgos.has(k)))
  const na = deTipo.length - propiasTodas.length

  // ¿el estado guardado es fresco? (misma huella de código en todas las que tocan)
  const claves = [...generales, ...propiasTodas]
  let guardadas = readEstado(dir)?.reglas ?? {}
  // solo las que tienen prueba dejan resultado: las demás son de una persona y nunca lo tendrían
  const conSonda = claves.filter((r) => sondas[r.n])
  const ahora = huella(dir)
  const fresco = conSonda.every((r) => guardadas[r.n]?.version === ahora)
  let comprobando = false
  if ((!fresco || o.refrescar) && o.aparte !== null && existsSync(join(dir, 'package.json'))) {
    if (o.aparte) {
      const hecha = `${ahora}\n${dir}`
      if (!andan.has(dir) && !intentadas.has(hecha)) {
        intentadas.add(hecha)
        andan.add(dir)
        void o.aparte(() => comprobar(dir)).catch(() => intentadas.delete(hecha)).finally(() => andan.delete(dir))
        // si la app estaba ocupada, falla enseguida: no se anuncia algo que no parte
        await new Promise((ok) => setImmediate(ok))
      }
      comprobando = andan.has(dir)
    } else try {
      await comprobar(dir)
      guardadas = readEstado(dir)?.reglas ?? {}
    } catch {}
  }

  let ok = 0
  let mal = 0
  let mano = 0
  for (const r of claves) {
    const t = tonoDe(guardadas[r.n])
    if (t === 'ok') ok++
    else if (t === 'mal') mal++
    else mano++
  }

  const grupos: GrupoReglas[] = GRUPOS_PANTALLA.map((g) => {
    const rs = generales.filter((r) => GRUPO_UI[r.grupo] === g)
    const fallan = rs.filter((r) => guardadas[r.n]?.estado === 'falta').length
    return {
      nombre: tr(`ciber.grupo.${g}`, undefined, o.idioma),
      resumen: tr(`ciber.grupo.${g}.resumen`, undefined, o.idioma),
      reglas: rs.length,
      fallan,
      estado: fallan ? ('mal' as const) : ('ok' as const),
      ...(g === 'cache' ? { propuesta: true } : {}),
    }
  })

  // las propias del tipo: primero las que fallan, luego las de una persona, al final las que cumplen
  const orden: Record<'mal' | 'mano' | 'ok', number> = { mal: 0, mano: 1, ok: 2 }
  const conPrueba = propiasTodas.filter((r) => sondas[r.n] || GUIAS[r.n])
  const ordenadas = [...conPrueba].sort((a, b) => orden[tonoDe(guardadas[a.n])] - orden[tonoDe(guardadas[b.n])] || a.n - b.n)
  const propias: ReglaPropia[] = ordenadas.slice(0, 8).map((r) => ({ n: r.n, regla: textoRegla(r, o.idioma), prueba: GUIAS[r.n] ?? textoPrueba(r, o.idioma), tono: tonoDe(guardadas[r.n]) }))

  const f = join(dir, '.puzel', 'estado.json')
  return {
    tipo,
    nombreTipo: nombreTipoDe(tipo, o.idioma),
    total: generales.length + deTipo.length,
    ok,
    mal,
    mano,
    na,
    grupos,
    propias,
    propiasTotal: conPrueba.length,
    comprobando,
    cuando: existsSync(f) ? new Date(statSync(f).mtimeMs).toISOString() : null,
  }
}

/** Las reglas en falta (generales y propias), con su texto: para las líneas «✗ …» de la terminal. */
export function fallasDe(dirIn: string): { regla: string; detalle: string; grupo: string }[] {
  const dir = resolve(dirIn)
  const guardadas = readEstado(dir)?.reglas ?? {}
  const textos = new Map(reglas().map((r) => [r.n, r]))
  return Object.entries(guardadas)
    .filter(([, e]) => e.estado === 'falta')
    .map(([n, e]) => {
      const r: Regla | undefined = textos.get(Number(n))
      return { regla: r ? textoRegla(r) : `regla ${n}`, detalle: e.detalle, grupo: r?.grupo ?? '' }
    })
    .sort((a, b) => a.regla.localeCompare(b.regla))
}

/** La salida de `puzel ciber reglas`, como la lámina (función pura: se prueba sin levantar nada). */
export function formatResumenReglas(r: ResumenReglas, extra: { fallas?: { regla: string; detalle: string }[] } = {}): string {
  const generales = r.grupos.reduce((s, g) => s + g.reglas, 0)
  const deTipo = r.total - generales
  const out: string[] = []
  out.push(deTipo > 0 ? tr('ciber.reglas.total', { total: r.total, generales, deTipo, tipo: r.nombreTipo ?? '' }) : tr('ciber.reglas.total_general', { total: r.total }))
  out.push('')
  out.push(tr('ciber.reglas.ok', { n: r.ok }))
  out.push(tr('ciber.reglas.mal', { n: r.mal }))
  out.push(tr('ciber.reglas.mano', { n: r.mano }))
  out.push(tr('ciber.reglas.na', { n: r.na }))
  if (extra.fallas?.length) {
    out.push('')
    for (const f of extra.fallas.slice(0, 8)) out.push(tr('ciber.reglas.falla', { regla: f.regla, detalle: f.detalle ? ` (${f.detalle.slice(0, 120)})` : '' }))
  }
  if (r.propias.length) {
    out.push('')
    out.push(tr('ciber.reglas.propias', { tipo: r.nombreTipo ?? '' }))
    for (const p of r.propias) {
      const marca = p.tono === 'ok' ? '✓' : p.tono === 'mal' ? '✗' : '?'
      out.push(`${marca} ${p.regla}`)
      if (p.tono !== 'ok' && p.prueba) out.push(tr('ciber.reglas.prueba', { texto: p.prueba }))
    }
    if (r.propiasTotal > r.propias.length) out.push(tr('ciber.reglas.quedan', { vistas: r.propias.length, n: r.propiasTotal }))
  }
  return out.join('\n')
}
