/**
 * El director: con el cuaderno y la hora dice qué sigue (`decidir`), y con lo que pasó dice cómo queda el cuaderno
 * (`aplicar`). Son dos funciones puras: no leen archivos, no lanzan nada y no le creen a ninguna IA. Lo que hay que hacer
 * lo ejecuta motor.ts, una cosa a la vez.
 */
import type { Cuaderno, Final, Intento, Medida, Motivo, Papel, Que, Tarea } from './cuaderno'
import type { Cupo } from './cupo'
import type { Veredicto } from './pedidos'

/** Con este uso la IA termina su tarea y entrega: no empieza otra. */
export const CASI = 90
/** Veces que la misma IA puede fallar en la misma tarea antes de preguntar. */
export const MAX_FALLOS = 2
/** Veces que se devuelve una tarea a la de repuesto; después solo la hace la principal. */
const MAX_DEVOLUCIONES = 2
/** Lanzamientos por tarea, contando cortes y revisiones: el freno de último recurso contra un ciclo sin fin. */
const TURNOS_POR_TAREA = 6
/** Cuántas revisa juntas la principal, para gastar menos. */
const GRUPO = 4
/** Tras un corte, cuánto se desconfía de un servicio que dice que todavía queda cupo. */
const TRAS_CORTE = 30 * 60_000
/** Se vuelve un poco después de la hora que dio el servicio, para no ir y venir. */
const MARGEN = 60_000

export type Orden =
  | { hacer: 'lanzar'; que: Que; quien: Papel; tarea?: number; /** revisar varias en un solo turno */ tareas?: number[] }
  /** volver a la última versión buena antes de seguir con otra cosa */
  | { hacer: 'regresar'; tarea: number; version: string }
  /** quitar de la app una tarea que la revisión devolvió */
  | { hacer: 'deshacer'; tarea: number }
  | { hacer: 'esperar'; hasta: number | null }
  | { hacer: 'parar'; motivo: Motivo; tarea?: number; nota?: string }
  | { hacer: 'terminar' }
  | { hacer: 'nada' }

export type Evento =
  | { tipo: 'cupo'; quien: Papel; cupo: Cupo }
  | { tipo: 'lanzado'; que: Que; quien: Papel; tarea?: number; tareas?: number[]; antes: string; costo: number; tokens: number }
  | { tipo: 'fin'; intento: Intento; /** solo al planificar */ tareas?: Tarea[]; /** solo al revisar */ veredicto?: Veredicto; /** al revisar varias: uno por tarea, por su número */ veredictos?: Record<number, Veredicto> }
  | { tipo: 'regresado'; tarea: number }
  | { tipo: 'deshecho'; tarea: number; bien: boolean }
  | { tipo: 'aprobado'; tareas?: Tarea[] }
  | { tipo: 'espera'; hasta: number | null }
  | { tipo: 'parar'; motivo: Motivo; tarea?: number; nota?: string }
  /** `sola`: pasó la hora o se prendió el computador; no es la persona diciendo que sí a gastar más */
  | { tipo: 'seguir'; sola?: boolean }
  /** `delicadasConB`: la persona cambió de idea sobre lo delicado (la principal vuelve en días) */
  | { tipo: 'pasar'; a: Papel; delicadasConB?: boolean }
  | { tipo: 'marcar'; tarea: number; como: 'aprobada' | 'por_hacer' | 'mia'; delicada?: boolean }
  /** la persona cambió lo que pide una tarea que falta */
  | { tipo: 'cambiar'; tarea: number; como: Pick<Tarea, 'titulo' | 'que' | 'noTocar' | 'comoSeSabe' | 'delicada'> }
  | { tipo: 'terminar' }
  | { tipo: 'detener' }

const FALLOS: Final[] = ['sin_cambios', 'no_compila', 'empeora', 'toco_prohibido', 'respuesta_mala', 'falla']
const cuenta = (xs: Intento[], quien: Papel) => xs.filter((i) => i.quien === quien && FALLOS.includes(i.final)).length
/** Las fallas de una IA en una tarea desde que la persona dijo que siguiera. Revisar y hacer se cuentan aparte. */
const fallos = (t: Tarea, quien: Papel, que: Que) => cuenta(t.intentos.slice(t.perdonados).filter((i) => i.que === que), quien)

/** Las partes de la app que son de esta tarea, en orden. Los cuadernos de antes tienen una sola. */
export const tramosDe = (t: Tarea): [string, string][] => t.tramos ?? (t.desde && t.hasta ? [[t.desde, t.hasta]] : [])
/** Lo que hizo este intento, con los malos que venían encadenados, se queda. */
function suma(t: Tarea, i: Intento) {
  const de = t.rota?.volver ?? i.antes
  if (de === i.despues) return
  // un cuaderno de antes, con la tarea a medias
  if (!t.tramos && t.desde && !t.hasta) return void (t.tramos = [[t.desde, i.despues]])
  const xs = [...tramosDe(t)]
  const u = xs.at(-1)
  // seguido del anterior (o encima de él): es el mismo tramo
  t.tramos = u && (u[1] === de || u[0] === de) ? [...xs.slice(0, -1), [u[0], i.despues]] : [...xs, [de, i.despues]]
}

/** Las últimas veces que la principal fue a corregirla no cambió nada. Otra clase de falla no cuenta. */
const nadaQueCambiar = (t: Tarea) => {
  const xs = t.intentos.slice(t.perdonados).filter((i) => i.que === 'corregir' && i.quien === 'a').slice(-MAX_FALLOS)
  return xs.length === MAX_FALLOS && xs.every((i) => i.final === 'sin_cambios')
}

export function disponible(c: Cuaderno, quien: Papel, ahora: number): boolean {
  const q = c.cupo[quien]
  if (!q || (q.vuelve !== undefined && q.vuelve + MARGEN <= ahora)) return true
  return !q.agotado && (q.usado ?? 0) < CASI
}

const pendiente = (t: Tarea) => t.estado === 'por_hacer' || t.estado === 'devuelta'
const hecha = (t: Tarea) => t.estado === 'sin_revisar' || t.estado === 'aprobada'
const puedeEmpezar = (c: Cuaderno, t: Tarea) => pendiente(t) && !t.mia && t.necesita.every((n) => c.tareas.some((x) => x.id === n && hecha(x)))
/** La que quedó a medias va primero: así sus cambios no se mezclan con los de otra. */
const enOrden = (c: Cuaderno) => [...c.tareas.filter((t) => t.empezada), ...c.tareas.filter((t) => !t.empezada)]
/** Lo que puede hacer la de repuesto: lo que no es delicado, no depende de algo que falta y no le salió mal ya dos veces. */
const paraB = (c: Cuaderno) => enOrden(c).find((t) => puedeEmpezar(c, t) && (!t.delicada || c.opciones.delicadasConB) && fallos(t, 'b', 'hacer') < MAX_FALLOS && t.devoluciones < MAX_DEVOLUCIONES)

const lanzarA = (t: Tarea, que: Que): Orden => (fallos(t, 'a', que) >= MAX_FALLOS ? { hacer: 'parar', motivo: 'trabada', tarea: t.id } : { hacer: 'lanzar', que, quien: 'a', tarea: t.id })
/** Lo que haría la principal ahora: primero lo que hizo la de repuesto, después lo que sigue. */
function conA(c: Cuaderno): Orden {
  const corrige = c.tareas.find((t) => t.estado === 'sin_revisar' && t.corregir)
  if (corrige) return lanzarA(corrige, 'corregir')
  const revisa = c.tareas.find((t) => t.estado === 'sin_revisar')
  if (revisa) return lanzarA(revisa, 'revisar')
  const sigue = enOrden(c).find((t) => puedeEmpezar(c, t))
  if (sigue) return lanzarA(sigue, 'hacer')
  return teToca(c) ?? { hacer: 'terminar' }
}
/** Lo que queda lo tomó la persona, o depende de eso. */
function teToca(c: Cuaderno): Orden | null {
  const t = c.tareas.find((x) => x.mia && pendiente(x))
  return t ? { hacer: 'parar', motivo: 'te_toca', tarea: t.id } : null
}

/** La primera hora en que vuelve alguna de esas. null: ninguna lo dijo. */
function masCerca(c: Cuaderno, quienes: Papel[], ahora: number): number | null {
  const horas = quienes.flatMap((p) => { const x = c.cupo[p]?.vuelve; return x !== undefined && x + MARGEN > ahora ? [x + MARGEN] : [] })
  return horas.length ? Math.min(...horas) : null
}
/**
 * Una piensa y la otra escribe. La principal revisa de a varias, para gastar poco, y escribe solo lo que la otra no puede:
 * lo delicado, lo que no le salió, o todo si se quedó sin cupo. null: ahora no puede ninguna.
 */
function orquesta(c: Cuaderno, hayA: boolean, hayB: boolean): Orden | null {
  // la persona pidió que escriba la principal: vale mientras ella pueda
  const escribeB = hayB && !(c.conA && hayA)
  const deB = escribeB ? paraB(c) : undefined
  if (c.forzada && deB) return { hacer: 'lanzar', que: 'hacer', quien: 'b', tarea: deB.id }
  const corrige = c.tareas.find((t) => t.estado === 'sin_revisar' && t.corregir)
  if (corrige) {
    // una vez, con lo que dijo la revisión; si no basta, la principal
    const yaPudo = corrige.intentos.slice(corrige.perdonados).some((i) => i.que === 'corregir' && i.quien === 'b' && i.final === 'bien')
    if (escribeB && !yaPudo && (!corrige.delicada || c.opciones.delicadasConB) && fallos(corrige, 'b', 'corregir') < MAX_FALLOS) return { hacer: 'lanzar', que: 'corregir', quien: 'b', tarea: corrige.id }
    if (hayA) return lanzarA(corrige, 'corregir')
  }
  if (hayA) {
    const porVer = c.tareas.filter((t) => t.estado === 'sin_revisar' && !t.corregir)
    // lo delicado, siempre y de a una
    const delicada = porVer.find((t) => t.delicada)
    if (delicada) return lanzarA(delicada, 'revisar')
    if (porVer.length >= GRUPO || (porVer.length && !deB)) {
      // si revisarlas juntas no resultó, de a una
      const juntas = porVer.filter((t) => !fallos(t, 'a', 'revisar')).slice(0, GRUPO)
      return juntas.length > 1 ? { hacer: 'lanzar', que: 'revisar', quien: 'a', tareas: juntas.map((t) => t.id) } : lanzarA(juntas[0] ?? porVer[0]!, 'revisar')
    }
    if (!deB) return conA(c)
  }
  return deB ? { hacer: 'lanzar', que: 'hacer', quien: 'b', tarea: deB.id } : null
}
function siguiente(c: Cuaderno, ahora: number): Orden {
  if (c.costo >= c.hastaCosto) return { hacer: 'parar', motivo: 'gasto' }
  if (c.turnos >= c.hastaTurnos) return { hacer: 'parar', motivo: 'turnos' }
  const [hayA, hayB] = [disponible(c, 'a', ahora), disponible(c, 'b', ahora)]
  if (c.estado === 'planificando') {
    // la lista la aprueba la persona: si la principal no puede, sirve la que proponga la de repuesto
    const quien: Papel | null = c.forzada && hayB ? 'b' : hayA ? 'a' : hayB ? 'b' : null
    if (!quien) return { hacer: 'esperar', hasta: masCerca(c, ['a', 'b'], ahora) }
    return cuenta(c.plan.slice(c.planPerdonados), quien) >= MAX_FALLOS ? { hacer: 'parar', motivo: 'plan' } : { hacer: 'lanzar', que: 'planificar', quien }
  }
  if (c.tareas.every((t) => t.estado === 'aprobada')) return { hacer: 'terminar' }
  const deB = paraB(c)
  if (c.forma === 'orquestacion') {
    const o = orquesta(c, hayA, hayB)
    if (o) return o
  } else if (hayA && !(c.forzada && hayB && deB)) return conA(c)
  else if (hayB && deB) return { hacer: 'lanzar', que: 'hacer', quien: 'b', tarea: deB.id }
  // nadie tiene nada que hacer al volver: no hay a quién esperar
  const deA = c.tareas.some((t) => t.estado === 'sin_revisar' || puedeEmpezar(c, t))
  if (!deA && teToca(c)) return teToca(c)!
  // la de repuesto solo cuenta para la hora si al volver tendría algo que hacer
  return { hacer: 'esperar', hasta: masCerca(c, deB ? ['a', 'b'] : ['a'], ahora) }
}

/** Qué sigue. Con algo en curso, nunca nada: jamás dos IA a la vez en la misma carpeta. */
export function decidir(c: Cuaderno, ahora: number): Orden {
  if (c.enCurso) return { hacer: 'nada' }
  const andando = c.estado === 'planificando' || c.estado === 'trabajando'
  const s: Orden = andando ? siguiente(c, ahora) : { hacer: 'nada' }
  // lo que quedó malo se saca siempre, también al pausar; salvo que la misma IA vaya a arreglarlo ahora
  const rota = c.tareas.find((t) => t.rota)
  if (rota) {
    const ultimo = rota.intentos.at(-1)
    const laMisma = s.hacer === 'lanzar' && s.tarea === rota.id && ultimo?.quien === s.quien && ultimo.que === s.que
    if (rota.rota!.siempre || !laMisma) return { hacer: 'regresar', tarea: rota.id, version: rota.rota!.volver }
  }
  // si son varias, la última primero: las de antes pueden estar debajo
  const quitar = andando && c.tareas.findLast((t) => t.deshacer)
  return quitar ? { hacer: 'deshacer', tarea: quitar.id } : s
}

/** ¿Quedó peor que la última vez que estuvo bien? */
export const empeoro = (antes: Medida, ahora: Medida): boolean =>
  ahora.detalles > antes.detalles || (!!antes.reglas && (!ahora.reglas || (ahora.reglas.total === antes.reglas.total ? ahora.reglas.cumple < antes.reglas.cumple : ahora.reglas.total - ahora.reglas.cumple > antes.reglas.total - antes.reglas.cumple)))

/** Dónde partió lo que quedó a medias, si nadie más trabajó después. */
const aMedias = (t: Tarea, i: Intento) => {
  const u = t.tramos?.at(-1)
  return t.tramos ? (u?.[1] === i.antes ? u[0] : undefined) : t.desde
}

function terminaTarea(c: Cuaderno, t: Tarea, i: Intento, v?: Veredicto) {
  t.intentos.push(i)
  if (i.que === 'revisar') {
    t.estado = 'sin_revisar'
    if (i.final !== 'bien' || !v) return
    // la revisión opina; aprobar además pide que Puzel haya medido bien lo que se revisa
    if (v.veredicto === 'aprueba' && t.intentos.some((x) => x.que !== 'revisar' && x.final === 'bien')) t.estado = 'aprobada'
    else if (v.veredicto === 'devuelve') Object.assign(t, { deshacer: true, devuelta: v.porque })
    else t.corregir = v.porque || i.nota
    return
  }
  const corrige = i.que === 'corregir'
  if (i.final === 'bien') {
    suma(t, i)
    t.hasta = i.despues
    if (i.medida) c.buena = i.medida
    t.empezada = false
    delete t.rota
    delete t.corregir
    t.estado = i.quien === 'a' ? 'aprobada' : 'sin_revisar'
    return
  }
  // la principal pidió corregir algo y, al mirarlo dos veces, no halló qué cambiar: lo que hay ya compilaba y vale. Lo delicado
  // lo decide la persona
  if (corrige && i.quien === 'a' && i.final === 'sin_cambios' && !t.delicada && !t.rota && !t.devuelta && nadaQueCambiar(t)) {
    delete t.corregir
    t.estado = 'aprobada'
    return
  }
  t.estado = corrige ? 'sin_revisar' : t.devuelta && !t.empezada ? 'devuelta' : 'por_hacer'
  const malo = i.final === 'no_compila' || i.final === 'empeora'
  // no cambió nada: sigue como estaba (compila === false sin archivos: no se pudo ni medir)
  if (!i.archivos.length && !malo && i.compila !== false) return
  // primera versión mala de la cadena: hasta ahí se vuelve, aunque después haya más intentos encima. Si este no cambió
  // nada y aun así está malo, lo malo venía de lo que quedó a medias
  const volver = t.rota?.volver ?? (malo && !i.archivos.length ? aMedias(t, i) : undefined) ?? i.antes
  if (malo) t.rota = { volver, siempre: false }
  else if (i.final === 'toco_prohibido' || !i.compila || t.rota) t.rota = { volver, siempre: true }
  else {
    // se cortó, pero compila: se sigue desde ahí
    suma(t, i)
    if (corrige) t.hasta = i.despues
    else t.empezada = true
  }
}

/** Cómo queda el cuaderno después de algo. Devuelve uno nuevo. */
export function aplicar(antes: Cuaderno, e: Evento, ahora: number): Cuaderno {
  const c = structuredClone(antes)
  c.cambiado = ahora
  const una = (id: number) => {
    const t = c.tareas.find((x) => x.id === id)
    if (!t) throw new Error(`tarea ${id}`)
    return t
  }
  switch (e.tipo) {
    case 'cupo': {
      if (!e.cupo.seguro) break
      const q = c.cupo[e.quien]
      const lleno = (e.cupo.usado ?? 0) >= CASI
      // se cortó hace poco: que diga que queda no basta, o se lanzaría y cortaría en círculo
      if (q?.corte !== undefined && !lleno && ahora - q.corte < TRAS_CORTE) break
      const { usado, vuelve, ventana } = e.cupo
      c.cupo[e.quien] = { ...(usado !== undefined ? { usado } : {}), ...(vuelve !== undefined ? { vuelve } : {}), ...(ventana !== undefined ? { ventana } : {}), agotado: (usado ?? 0) >= 100, ...(lleno && q?.corte !== undefined ? { corte: q.corte } : {}) }
      break
    }
    case 'lanzado': {
      if (c.enCurso) throw new Error('ya hay una IA trabajando')
      c.enCurso = { que: e.que, quien: e.quien, ia: c[e.quien], ...(e.tarea ? { tarea: e.tarea } : {}), ...(e.tareas ? { tareas: e.tareas } : {}), empezo: ahora, antes: e.antes, costoAntes: e.costo, tokensAntes: e.tokens }
      c.turnos++
      // la de repuesto ya no tenía qué hacer: desde aquí manda de nuevo la principal
      if (e.quien === 'a') c.forzada = false
      if (e.tarea && e.que === 'hacer') {
        const t = una(e.tarea)
        t.estado = 'en_curso'
        // si no queda nada de un intento anterior, la tarea parte de aquí: al deshacerla no se lleva lo de otras
        if (!t.desde || (!t.empezada && !t.rota)) {
          t.desde = e.antes
          t.tramos = []
        }
      }
      break
    }
    case 'fin': {
      const { intento: i } = e
      const { tarea, tareas } = c.enCurso ?? {}
      c.enCurso = null
      c.costo += i.costo
      c.tokens += i.tokens
      if (i.final === 'sin_cupo') {
        const q = c.cupo[i.quien]
        // una hora que ya pasó no dice cuándo vuelve
        c.cupo[i.quien] = { agotado: true, corte: ahora, ...(q?.vuelve && q.vuelve > ahora ? { vuelve: q.vuelve, ...(q.ventana ? { ventana: q.ventana } : {}) } : {}) }
      }
      if (i.que === 'planificar') {
        c.plan.push(i)
        if (i.final === 'bien' && e.tareas) Object.assign(c, { tareas: e.tareas, estado: 'por_aprobar' })
      } else if (tareas) {
        tareas.forEach((n, k) => {
          const v = e.veredictos?.[n]
          terminaTarea(c, una(n), { ...i, grupo: tareas, ...(v ? { nota: v.porque } : {}), ...(k ? { costo: 0, tokens: 0 } : {}) }, v)
        })
      } else if (tarea) terminaTarea(c, una(tarea), i, e.veredicto)
      break
    }
    case 'regresado': {
      const t = una(e.tarea)
      // si se volvió a antes de lo que estaba a medias, eso ya no está
      if (t.tramos && t.tramos.at(-1)?.[0] === t.rota?.volver) t.tramos.pop()
      if (t.rota?.volver === t.desde) t.empezada = false
      delete t.rota
      break
    }
    case 'deshecho': {
      const t = una(e.tarea)
      delete t.deshacer
      // si lo de después se apoya en ella no se puede sacar sola: se corrige encima
      if (!e.bien) t.corregir = t.devuelta ?? ''
      else {
        Object.assign(t, { estado: 'devuelta', empezada: false, devoluciones: t.devoluciones + 1 })
        delete t.desde
        delete t.hasta
        delete t.tramos
      }
      break
    }
    case 'aprobado':
      if (c.estado !== 'por_aprobar') break
      if (e.tareas) c.tareas = e.tareas
      c.estado = 'trabajando'
      c.hastaTurnos = c.turnos + 4 + c.tareas.length * TURNOS_POR_TAREA
      break
    case 'espera':
      Object.assign(c, { estado: 'esperando', espera: e.hasta })
      break
    case 'parar':
      Object.assign(c, { estado: c.estado === 'por_aprobar' ? 'por_aprobar' : 'pausada', espera: null, motivo: { clave: e.motivo, ...(e.tarea ? { tarea: e.tarea } : {}), ...(e.nota ? { nota: e.nota } : {}) } })
      break
    case 'seguir': {
      if (c.estado !== 'pausada' && c.estado !== 'esperando') break
      const era = c.motivo?.clave
      Object.assign(c, { estado: c.tareas.length ? 'trabajando' : 'planificando', motivo: null, espera: null })
      if (e.sola) break
      // la persona dijo que siga: otro tanto de gasto y de intentos, y se prueba de nuevo la que no se sabe cuándo vuelve
      if (era === 'gasto') c.hastaCosto = c.costo + c.opciones.tope
      if (era === 'turnos') c.hastaTurnos = c.turnos + 4 + c.tareas.filter((t) => t.estado !== 'aprobada').length * TURNOS_POR_TAREA
      if (era === 'trabada' || era === 'plan') {
        c.planPerdonados = c.plan.length
        for (const t of c.tareas) t.perdonados = t.intentos.length
      }
      for (const p of ['a', 'b'] as const) if (c.cupo[p] && c.cupo[p].vuelve === undefined) c.cupo[p] = null
      break
    }
    case 'pasar':
      c.forzada = e.a === 'b'
      if (c.forma === 'orquestacion') c.conA = e.a === 'a'
      if (e.delicadasConB !== undefined) c.opciones.delicadasConB = e.delicadasConB
      // la persona sabe algo que Puzel no: se le cree y se prueba
      c.cupo[e.a] = null
      if (c.estado === 'esperando' || c.estado === 'pausada') Object.assign(c, { estado: c.tareas.length ? 'trabajando' : 'planificando', motivo: null, espera: null })
      break
    case 'marcar': {
      const t = una(e.tarea)
      if (e.delicada !== undefined) t.delicada = e.delicada
      if (e.como === 'aprobada') {
        Object.assign(t, { estado: 'aprobada', porPersona: true, empezada: false })
        for (const k of ['corregir', 'deshacer', 'rota', 'mia'] as const) delete t[k]
      } else if (e.como === 'mia') {
        if (pendiente(t)) t.mia = true
      } else if (t.mia) {
        delete t.mia
      } else if (hecha(t)) {
        // hacerla de nuevo: parte de lo que hay
        Object.assign(t, { estado: 'por_hacer', perdonados: t.intentos.length })
        for (const k of ['corregir', 'deshacer', 'porPersona'] as const) delete t[k]
      }
      break
    }
    case 'cambiar': {
      const t = una(e.tarea)
      // es otro encargo: lo que falló antes ya no cuenta
      if (pendiente(t)) Object.assign(t, e.como, { resumen: undefined, perdonados: t.intentos.length, devoluciones: 0 })
      break
    }
    case 'terminar':
      Object.assign(c, { estado: 'terminada', motivo: null, espera: null })
      break
    case 'detener':
      Object.assign(c, { estado: 'detenida', motivo: null, espera: null })
  }
  return c
}
