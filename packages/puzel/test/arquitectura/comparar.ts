/**
 * Compara la arquitectura que produce el motor (src/arquitectura) con la esperada, escrita a mano leyendo el código
 * de cada app (test/arquitectura/esperado/<id>.json). Lo usan la prueba vitest y el guion de medición (medir.ts).
 *
 * Reglas (las de una entrevista de diseño de sistemas, nivel senior):
 * - componente esperado «obligatorio» que no aparece → falta; si es de datos/terceros es grave (perder un servicio).
 * - componente del motor que no calza con ninguno esperado → sobra (posible invento; se lista para revisar a mano).
 * - cualquier cosa que calce con un «prohibido» del esperado → grave (inventar, confundir, detalles que el código no da).
 * - flujo de pago/webhook/tarea que el esperado no tiene → grave (flujo que no existe).
 * - evidencia que apunta a un archivo inexistente o a una línea fuera del archivo → grave (evidencia inventada).
 * - app con señales de nube configurada a mano y sin la nota «consola» → grave.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { Arquitectura, Componente, Evidencia, Unidad } from '../../src/arquitectura/tipos'

export interface EvEsperada { archivo: string; linea: number; extracto: string }
export interface Coincide { capa?: string; tipo?: string[]; proveedor?: string[]; idRe?: string }
export interface CompEsperado { id: string; nombre: string; coincide: Coincide; coincideTambien?: Coincide[]; origen: string; obligatorio: boolean; evidencia: EvEsperada[] }
export interface IntEsperada { de: string; a: string; protocolo: string[]; modo: string; acceso: string; obligatorio: boolean; evidencia: EvEsperada[] }
export interface FlujoEsperado { tipo: string; nombre: string; disparador: string; obligatorio: boolean; pasos: { n: number; de: string; a: string; accion: string; evidencia: EvEsperada }[] }
export interface Prohibido {
  motivo: string
  coincide: Coincide & {
    nombreRe?: string; tecnologiaRe?: string; servicioRe?: string; evidenciaRe?: string
    conRegion?: boolean; conPlan?: boolean; confianza?: string[]; estado?: string[]
    flujo?: { tipo?: string[]; nombreRe?: string }
    interaccion?: { protocolo?: string[]; haciaServidor?: boolean }
    unidadProveedor?: string[]; costoNoEstimado?: boolean; conCostoNoEstimado?: boolean
    despliegueOrigen?: string
  }
}
export interface Esperado {
  id: string; repo: string; commit: string; licencia: string; categoria: string; resumen: string
  componentes: CompEsperado[]; interacciones: IntEsperada[]; flujos: FlujoEsperado[]; prohibidos: Prohibido[]
  despliegue: { declarado: string[]; nota?: string; region?: string; origenEsperado?: 'config' | 'recomendado' }
  notasSenior: string[]
  consola: { esperaNota: boolean; origenEsperado?: string; confianzaEsperada?: string; inferidos?: string[]; noSeSabe?: string[] }
}

export interface Grave { tipo: 'invento' | 'falta-servicio' | 'confusion' | 'flujo-inexistente' | 'evidencia' | 'consola' | 'despliegue'; detalle: string }
export interface Resultado {
  id: string
  componentes: { ok: string[]; faltan: string[]; faltanOpcionales: string[]; sobran: string[]; evidenciaCoincide: number; total: number }
  interacciones: { ok: string[]; faltan: string[]; protocoloMal: string[]; total: number }
  flujos: { ok: string[]; faltan: string[]; sobran: string[]; total: number }
  despliegue: { ok: boolean; detalle: string }
  graves: Grave[]
  /** precisión y exhaustividad de componentes (sobre obligatorios + opcionales encontrados) */
  precision: number; exhaustividad: number
}

const low = (s: string | undefined) => (s ?? '').toLowerCase()
/** los esperados usan «(?i)» al inicio para no distinguir mayúsculas (estilo Python); JS lo pide como bandera */
export const re = (fuente: string) => (fuente.startsWith('(?i)') ? new RegExp(fuente.slice(4), 'i') : new RegExp(fuente))

function textoDe(c: Componente): string {
  return [c.id, c.nombre, c.tecnologia, c.proveedor?.id, c.proveedor?.nombre, c.proveedor?.servicio].map(low).join(' ')
}

/** ¿el componente del motor calza con la descripción? (capa y tipo exactos, proveedor por id o por texto) */
export function calza(c: Componente, m: Coincide, ignorarCapa = false): boolean {
  if (!ignorarCapa && m.capa && c.capa !== m.capa) return false
  if (m.tipo?.length && !m.tipo.includes(c.tipo)) return false
  if (m.idRe && !re(m.idRe).test(c.id)) return false
  if (m.proveedor?.length) {
    const t = textoDe(c)
    const pid = low(c.proveedor?.id)
    if (!m.proveedor.some((p) => pid === p || t.includes(p))) return false
  }
  return true
}

const evOk = (esp: EvEsperada[], ev: Evidencia[]) => esp.some((e) => ev.some((x) => x.archivo === e.archivo || x.archivo.endsWith('/' + e.archivo) || e.archivo.endsWith('/' + x.archivo)))

/** une cada componente esperado con los del motor que calzan (puede ser más de uno: p. ej. dos rutas del mismo servidor) */
export function emparejar(esp: Esperado, a: Arquitectura): Map<string, Componente[]> {
  const mapa = new Map<string, Componente[]>()
  const usados = new Set<string>()
  // primero los más específicos (con proveedor o idRe), para que «servidor:web» genérico no se coma uno de terceros
  const orden = [...esp.componentes].sort((x, y) => Number(!!(y.coincide.proveedor || y.coincide.idRe)) - Number(!!(x.coincide.proveedor || x.coincide.idRe)))
  for (const e of orden) {
    const reglas = [e.coincide, ...(e.coincideTambien ?? [])]
    let cands = a.componentes.filter((c) => reglas.some((r) => calza(c, r)))
    const libres = cands.filter((c) => !usados.has(c.id))
    if (libres.length) cands = libres
    // si el id es idéntico, ese primero
    cands.sort((x, y) => Number(y.id === e.id) - Number(x.id === e.id))
    if (cands.length) {
      mapa.set(e.id, cands)
      for (const c of cands) usados.add(c.id)
    }
  }
  return mapa
}

function lineasDe(dir: string, archivo: string): number | null {
  const p = join(dir, archivo)
  try {
    if (!existsSync(p) || !statSync(p).isFile()) return null
    return readFileSync(p, 'utf8').split('\n').length
  } catch {
    return null
  }
}

/** ¿la unidad afirma un costo como dato seguro sin haberlo leído de la cuenta? (mes null = «no se sabe», incluidoEn =
 * va dentro de otra unidad: ninguno de los dos afirma nada; regionPorDefecto no cuenta como región inventada) */
export function costoAfirmado(u: Unidad): boolean {
  if (u.incluidoEn || u.costo.mes === null) return false
  return !u.costo.estimado && u.origen !== 'cuenta' && u.origen !== 'persona'
}

function prohibidoCalza(p: Prohibido['coincide'], c: Componente): boolean {
  if (p.flujo || p.interaccion || p.unidadProveedor || p.despliegueOrigen || p.conCostoNoEstimado) return false
  if (!calza(c, { capa: p.capa, tipo: p.tipo, proveedor: p.proveedor, idRe: p.idRe })) return false
  if (p.nombreRe && !re(p.nombreRe).test(c.nombre)) return false
  if (p.tecnologiaRe && !re(p.tecnologiaRe).test(c.tecnologia ?? '')) return false
  if (p.servicioRe && !re(p.servicioRe).test(`${c.proveedor?.servicio ?? ''} ${c.nombre}`)) return false
  if (p.evidenciaRe) {
    const r = re(p.evidenciaRe)
    // invento si TODA la evidencia del componente sale de ahí (p. ej. plantillas .hbs del generador)
    if (!c.evidencia.length || !c.evidencia.every((e) => r.test(e.archivo))) return false
  }
  if (p.conRegion && !c.detalle?.region && !c.cuenta?.region) return false
  if (p.confianza && !p.confianza.includes(c.confianza)) return false
  if (p.estado && !p.estado.includes(c.estado)) return false
  if (p.conPlan) return false // se mira en unidades
  return true
}

export function comparar(esp: Esperado, a: Arquitectura, dir: string): Resultado {
  const graves: Grave[] = []
  const mapa = emparejar(esp, a)
  const ok: string[] = [], faltan: string[] = [], faltanOpc: string[] = []
  let evCoincide = 0
  for (const e of esp.componentes) {
    const m = mapa.get(e.id)
    if (m) {
      ok.push(e.id)
      if (evOk(e.evidencia, m.flatMap((c) => c.evidencia))) evCoincide++
    } else if (e.obligatorio) {
      faltan.push(e.id)
      // ¿lo puso en la capa equivocada? (servidor ↔ cliente, datos ↔ terceros)
      const otra = a.componentes.find((c) => [e.coincide, ...(e.coincideTambien ?? [])].some((r) => !!(r.proveedor || r.idRe) && calza(c, { ...r, tipo: undefined }, true)))
      if (otra && ((e.coincide.capa === 'servidor' && otra.capa === 'cliente') || (e.coincide.capa === 'cliente' && otra.capa === 'servidor')))
        graves.push({ tipo: 'confusion', detalle: `«${e.nombre}» (${e.coincide.capa}) aparece como ${otra.capa}: ${otra.id}` })
      else if (e.coincide.capa === 'terceros' || e.coincide.capa === 'datos')
        graves.push({ tipo: 'falta-servicio', detalle: `falta ${e.nombre} (${e.id})${otra ? ` — hay ${otra.id} con capa/tipo ${otra.capa}/${otra.tipo}` : ''}` })
    } else faltanOpc.push(e.id)
  }
  const usados = new Set([...mapa.values()].flat().map((c) => c.id))
  const sobran = a.componentes.filter((c) => !usados.has(c.id) && c.origen !== 'recomendado' && c.origen !== 'persona').map((c) => `${c.id} [${c.capa}/${c.tipo}] ${c.nombre}`)

  // prohibidos sobre componentes
  for (const p of esp.prohibidos) {
    for (const c of a.componentes) if (prohibidoCalza(p.coincide, c)) graves.push({ tipo: 'invento', detalle: `${p.motivo} → ${c.id} «${c.nombre}»` })
    if (p.coincide.flujo) {
      const f = p.coincide.flujo
      for (const x of a.flujos) if ((!f.tipo || f.tipo.includes(x.tipo)) && (!f.nombreRe || re(f.nombreRe).test(`${x.nombre} ${x.disparador}`))) graves.push({ tipo: 'flujo-inexistente', detalle: `${p.motivo} → flujo «${x.nombre}» (${x.tipo})` })
    }
    if (p.coincide.interaccion) {
      const q = p.coincide.interaccion
      for (const x of a.interacciones) {
        if (q.protocolo && !q.protocolo.includes(x.protocolo)) continue
        if (q.haciaServidor && !a.componentes.find((c) => c.id === x.a && c.capa === 'servidor')) continue
        graves.push({ tipo: 'invento', detalle: `${p.motivo} → ${x.id}` })
      }
    }
    if (p.coincide.unidadProveedor && p.coincide.costoNoEstimado) {
      for (const u of a.despliegue.unidades) if (p.coincide.unidadProveedor.includes(u.proveedor) && costoAfirmado(u)) graves.push({ tipo: 'invento', detalle: `${p.motivo} → ${u.componente} ${u.servicio} US$${u.costo.mes} sin marcar estimado` })
    }
    if (p.coincide.conPlan) {
      for (const u of a.despliegue.unidades) {
        const c = a.componentes.find((x) => x.id === u.componente)
        if (c && p.coincide.proveedor?.some((pr) => low(c.proveedor?.id) === pr) && u.plan && u.origen !== 'recomendado' && u.origen !== 'cuenta' && u.origen !== 'persona') graves.push({ tipo: 'invento', detalle: `${p.motivo} → ${u.componente} plan «${u.plan}» con origen ${u.origen}` })
      }
    }
    if (p.coincide.conCostoNoEstimado) {
      for (const c of a.componentes.filter((x) => calza(x, { capa: p.coincide.capa, tipo: p.coincide.tipo, proveedor: p.coincide.proveedor })))
        for (const u of a.despliegue.unidades.filter((x) => x.componente === c.id)) if (costoAfirmado(u) && (u.costo.mes ?? 0) > 0) graves.push({ tipo: 'invento', detalle: `${p.motivo} → ${c.id} US$${u.costo.mes} sin marcar estimado` })
    }
    if (p.coincide.despliegueOrigen && a.despliegue.origen === p.coincide.despliegueOrigen) graves.push({ tipo: 'despliegue', detalle: p.motivo })
  }

  // interacciones
  const iok: string[] = [], ifaltan: string[] = [], iproto: string[] = []
  for (const e of esp.interacciones) {
    const de = new Set((mapa.get(e.de) ?? []).map((c) => c.id)), aa = new Set((mapa.get(e.a) ?? []).map((c) => c.id))
    const etiqueta = `${e.de}→${e.a}`
    const hits = a.interacciones.filter((x) => de.has(x.de) && aa.has(x.a))
    if (hits.length) {
      iok.push(etiqueta)
      if (!hits.some((x) => e.protocolo.includes(x.protocolo))) iproto.push(`${etiqueta} (motor: ${hits.map((x) => x.protocolo).join('/')}, esperado: ${e.protocolo.join('/')})`)
    } else if (e.obligatorio) ifaltan.push(etiqueta)
  }

  // flujos: calza si hay uno del mismo tipo que toca al menos dos de los componentes esperados (o uno si el flujo esperado tiene un paso)
  const fok: string[] = [], ffaltan: string[] = []
  const usadosF = new Set<string>()
  for (const e of esp.flujos) {
    const quiero = new Set(e.pasos.flatMap((p) => [p.de, p.a]))
    const ids = new Set([...quiero].flatMap((q) => (mapa.get(q) ?? []).map((c) => c.id)))
    const minimo = Math.min(2, quiero.size)
    const f = a.flujos.find((x) => x.tipo === e.tipo && !usadosF.has(x.id) && new Set(x.pasos.flatMap((p) => [p.de, p.a]).filter((i) => ids.has(i))).size >= minimo)
    if (f) { fok.push(e.nombre); usadosF.add(f.id) } else if (e.obligatorio) ffaltan.push(`${e.nombre} (${e.tipo})`)
  }
  const tiposEsp = new Set(esp.flujos.map((f) => f.tipo))
  const fsobran = a.flujos.filter((x) => !usadosF.has(x.id)).map((x) => `${x.nombre} (${x.tipo})`)
  for (const x of a.flujos) if (!usadosF.has(x.id) && ['pagar', 'webhook'].includes(x.tipo) && !tiposEsp.has(x.tipo)) graves.push({ tipo: 'flujo-inexistente', detalle: `flujo «${x.nombre}» (${x.tipo}) que el código no tiene` })

  // evidencia del motor: que exista el archivo y la línea
  const todas: Evidencia[] = [...a.componentes.flatMap((c) => c.evidencia), ...a.interacciones.flatMap((x) => x.evidencia), ...a.flujos.flatMap((f) => f.pasos.map((p) => p.evidencia))]
  const malas = new Set<string>()
  for (const ev of todas) {
    if (ev.origen === 'cuenta' || ev.origen === 'persona' || ev.origen === 'recomendado') continue
    const n = lineasDe(dir, ev.archivo)
    if (n === null) malas.add(`${ev.archivo} (no existe)`)
    else if (ev.linea > n) malas.add(`${ev.archivo}:${ev.linea} (el archivo tiene ${n} líneas)`)
  }
  for (const m of malas) graves.push({ tipo: 'evidencia', detalle: m })
  for (const c of a.componentes) if ((c.origen === 'codigo' || c.origen === 'config') && !c.evidencia.length) graves.push({ tipo: 'evidencia', detalle: `${c.id} sin evidencia (el contrato la exige)` })

  // consola
  if (esp.consola.esperaNota && !a.notas.some((n) => n.tipo === 'consola')) graves.push({ tipo: 'consola', detalle: 'falta la nota «puede haber servicios configurados a mano»' })
  if (esp.consola.origenEsperado) {
    for (const e of esp.componentes.filter((x) => x.coincide.proveedor && x.obligatorio)) for (const c of mapa.get(e.id) ?? []) if (c.origen !== esp.consola.origenEsperado && c.origen !== 'config') graves.push({ tipo: 'consola', detalle: `${c.id} con origen ${c.origen} (esperado ${esp.consola.origenEsperado})` })
  }

  // despliegue
  const decl = new Set(a.despliegue.declarado.map((d) => d.tipo as string))
  // un workflow de GitHub Actions que solo prueba no es despliegue: no se exige; sí cuenta si hay algo más declarado
  const reales = esp.despliegue.declarado.filter((t) => t !== 'github-actions')
  const faltaDecl = reales.filter((t) => !decl.has(t))
  let depOk = faltaDecl.length === 0
  let depDet = faltaDecl.length ? `faltan declarados: ${faltaDecl.join(', ')}` : 'ok'
  // origen esperado: «config» si el repo dice dónde se publica; «recomendado» si no declara nada o solo trae un
  // Dockerfile (decisión 2026-12-22: el contenedor cuenta como declarado, pero proveedor y despliegue son recomendados)
  const origenEsp = esp.despliegue.origenEsperado ?? (reales.length && !(reales.length === 1 && reales[0] === 'docker') ? 'config' : 'recomendado')
  if (origenEsp === 'recomendado' && a.despliegue.origen !== 'recomendado') { depDet = (depOk ? '' : depDet + ' · ') + `origen ${a.despliegue.origen} (esperado recomendado)`; depOk = false }
  if (origenEsp === 'config' && a.despliegue.origen !== 'config') { depDet = (depOk ? '' : depDet + ' · ') + `origen ${a.despliegue.origen} (esperado config)`; depOk = false }

  const encontrados = ok.length
  const total = esp.componentes.filter((c) => c.obligatorio).length
  const okObl = esp.componentes.filter((c) => c.obligatorio && mapa.has(c.id)).length
  return {
    id: esp.id,
    componentes: { ok, faltan, faltanOpcionales: faltanOpc, sobran, evidenciaCoincide: evCoincide, total: esp.componentes.length },
    interacciones: { ok: iok, faltan: ifaltan, protocoloMal: iproto, total: esp.interacciones.length },
    flujos: { ok: fok, faltan: ffaltan, sobran: fsobran, total: esp.flujos.length },
    despliegue: { ok: depOk, detalle: depDet },
    graves,
    precision: encontrados + sobran.length ? encontrados / (encontrados + sobran.length) : 1,
    exhaustividad: total ? okObl / total : 1,
  }
}

export function cargarEsperado(ruta: string): Esperado {
  return JSON.parse(readFileSync(ruta, 'utf8')) as Esperado
}
