/**
 * La lógica de la «Línea de tiempo» (Timeline de VS Code, src/vs/workbench/contrib/timeline) y de la lista compacta de
 * «Puntos de regreso», sin pantalla, para probarla sola:
 * - `desdeAhora`: el `fromNow` de VS Code (src/vs/base/common/date.ts), con los textos de su paquete de idioma.
 * - `conTiempos`: como `updateRelativeTime` del panel: si un elemento dice lo mismo que el de arriba («3 días»), no se
 *   repite (se dibuja una rayita), y así la lista queda agrupada por fecha relativa.
 * - `mezclar`: une el Historial local (puntos de regreso) y el de Git, más nuevos primero.
 * - `sesiones`: agrupa los puntos de regreso que se hicieron seguidos (menos de 30 minutos entre uno y otro).
 */
import { rellenar, t as tr, TEXTOS, locale, type Idioma } from '@/lib/idioma'
import type { PedidoDif } from './diferencias'
import type { ElementoLinea, LineaDeTiempo } from './tipos'
import { dichoVersion } from '@/lib/texto-version'

export type Fuente = 'local' | 'git'
/** Un elemento de la línea de tiempo, ya listo para pintar. */
export interface Elemento {
  fuente: Fuente
  /** hash del commit o id del punto */
  id: string
  titulo: string
  /** git: el autor; local: quién («Tú», «Chat», «OpenCode en la terminal», «Afuera»…) o '' */
  autor: string
  correo?: string
  cuando: number
  /** cómo se llamaba el archivo en ese momento */
  ruta: string
  corto?: string
  /** git: el commit anterior que tocó el archivo (lo que VS Code compara: anterior ↔ este). Sin él: árbol vacío. */
  anterior?: string
  mas?: number
  menos?: number
}

// ---------------------------------------------------------------- fecha relativa (fromNow de VS Code)
const MINUTO = 60
const HORA = MINUTO * 60
const DIA = HORA * 24
const SEMANA = DIA * 7
const MES = DIA * 30
const ANO = DIA * 365

/** «Ahora», «5 min», «3 h», «2 días», «1 semana»… (`completo`: con palabras enteras, para lectores de pantalla). */
export function desdeAhora(fecha: number, ahora = Date.now(), completo = false): string {
  const s = Math.round((ahora - fecha) / 1000)
  if (s < -30) return tr('pantalla-linea-tiempo.rel.en', { tiempo: desdeAhora(ahora + (ahora - fecha), ahora, completo) })
  if (s < 30) return tr('pantalla-linea-tiempo.rel.ahora')
  const c = completo ? 'rel_completo' : 'rel'
  if (s < MINUTO) return tr(`pantalla-linea-tiempo.${c}.segundos`, { n: s })
  if (s < HORA) return tr(`pantalla-linea-tiempo.${c}.minutos`, { n: Math.round(s / MINUTO) })
  if (s < DIA) return tr(`pantalla-linea-tiempo.${c}.horas`, { n: Math.round(s / HORA) })
  if (s < SEMANA) return tr(`pantalla-linea-tiempo.${c}.dias`, { n: Math.round(s / DIA) })
  if (s < MES) return tr(`pantalla-linea-tiempo.${c}.semanas`, { n: Math.round(s / SEMANA) })
  if (s < ANO) return tr(`pantalla-linea-tiempo.${c}.meses`, { n: Math.round(s / MES) })
  return tr(`pantalla-linea-tiempo.${c}.anos`, { n: Math.round(s / ANO) })
}
/** La fecha entera del tooltip, como el Historial local de VS Code: año, mes en palabras, día, hora y minuto. */
export const fechaLarga = (fecha: number) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: 'numeric' }).format(fecha)

export interface ConTiempo extends Elemento { relativo: string; relativoCompleto: string; repetido: boolean }
/** Pone la fecha relativa y marca las que repiten la del elemento de arriba. */
export function conTiempos(xs: Elemento[], ahora = Date.now()): ConTiempo[] {
  let antes: string | undefined
  return xs.map((x) => {
    const relativo = desdeAhora(x.cuando, ahora)
    const repetido = antes !== undefined && relativo === antes
    antes = relativo
    return { ...x, relativo, relativoCompleto: desdeAhora(x.cuando, ahora, true), repetido }
  })
}

// ---------------------------------------------------------------- de lo que manda el motor a elementos
/** Del contrato (`scm/linea-tiempo`). */
export function desdeContrato(l: LineaDeTiempo): Elemento[] {
  return ordenar(l.elementos.map((e: ElementoLinea & { padre?: string; mas?: number; menos?: number; correo?: string }) => ({
    fuente: e.fuente, id: e.id, titulo: e.fuente === 'local' ? dichoVersion(e.titulo) : e.titulo, autor: e.autor, cuando: Date.parse(e.cuando), ruta: e.ruta,
    ...(e.corto ? { corto: e.corto } : {}), ...(e.correo ? { correo: e.correo } : {}), ...(e.mas != null ? { mas: e.mas, menos: e.menos ?? 0 } : {}),
  })))
}
/** Un punto de `scm/puntos` (con sus renglones). */
export interface PuntoMotor { id: string; cuando: string; texto: string; quien?: string; archivos: { ruta: string; mas: number; menos: number; binario?: boolean }[]; mas: number; menos: number }
const ordenar = (xs: Elemento[]) => {
  const out = [...xs].sort((a, b) => b.cuando - a.cuando)
  // en Git, VS Code compara cada commit con el anterior que tocó el mismo archivo
  const git = out.filter((x) => x.fuente === 'git')
  git.forEach((x, i) => {
    const a = git[i + 1]
    if (a) x.anterior = a.id
  })
  return out
}
/** Junta las fuentes, más nuevos primero (a la misma hora, primero el Historial local, como VS Code). */
export const mezclar = (...fuentes: Elemento[][]): Elemento[] => ordenar(fuentes.flat())
export const filtrar = (xs: Elemento[], fuera: ReadonlySet<Fuente>) => xs.filter((x) => !fuera.has(x.fuente))

/** El mensaje cuando no hay nada que mostrar, con la misma lógica que VS Code (timelinePane.ts, `updateFilterMessage`). */
export function mensajeVacio(fuera: ReadonlySet<Fuente>, hayGit: boolean): string {
  let m: string
  if (fuera.has('local') && fuera.has('git')) m = tr('pantalla-linea-tiempo.todo_filtrado')
  else if (!fuera.has('local')) m = tr('pantalla-linea-tiempo.sin_local')
  else m = tr('pantalla-linea-tiempo.sin_filtrado')
  return hayGit || fuera.has('git') ? m : `${m} ${tr('pantalla-linea-tiempo.sin_scm')}`
}

// ---------------------------------------------------------------- quién
/** Lo que guarda el motor en español («Tú», «Chat», «OpenCode en la terminal», «Afuera», «deshace a X», «A o B»), en el idioma de la pantalla. */
export function quienDice(q: string): string {
  if (!q) return ''
  if (q.includes(' o ')) return q.split(' o ').map(quienDice).join(tr('pantalla-linea-tiempo.quien.o'))
  const d = /^deshace a (.+)$/.exec(q)
  if (d) return tr('pantalla-linea-tiempo.quien.deshace', { quien: quienDice(d[1]!) })
  if (q === 'Tú') return tr('pantalla-linea-tiempo.quien.tu')
  if (q === 'Chat') return tr('pantalla-linea-tiempo.quien.chat')
  if (q === 'Afuera') return tr('pantalla-linea-tiempo.quien.afuera')
  const p = /^(.+) en la terminal$/.exec(q)
  if (p) return tr('pantalla-linea-tiempo.quien.terminal', { programa: p[1]! })
  return q
}
/** El codicon de quién hizo el punto: tú, la IA del chat, una IA en la terminal, un programa de afuera. */
export function iconoDeQuien(q: string | undefined): string {
  if (!q) return 'history'
  if (/^deshace a /.test(q)) return 'discard'
  if (q.includes(' o ')) return 'organization'
  if (q === 'Tú') return 'account'
  if (q === 'Chat') return 'sparkle'
  if (/ en la terminal$/.test(q)) return 'terminal'
  if (q === 'Afuera') return 'globe'
  return 'person'
}

// ---------------------------------------------------------------- puntos de regreso compactos
export interface Sesion { clave: string; desde: number; hasta: number; puntos: PuntoMotor[] }
/** Los puntos (más nuevos primero) en sesiones: los hechos con menos de `hueco` minutos entre uno y otro. */
export function sesiones(ps: PuntoMotor[], hueco = 30): Sesion[] {
  const out: Sesion[] = []
  for (const p of ps) {
    const t = Date.parse(p.cuando)
    const s = out.at(-1)
    if (s && s.desde - t <= hueco * 60_000) (s.puntos.push(p), (s.desde = t))
    else out.push({ clave: p.id, desde: t, hasta: t, puntos: [p] })
  }
  return out
}
/**
 * Lo que dice cada punto. Si el texto solo repite quién fue («Cambios de OpenCode en la terminal», que ya se ve en el
 * ícono), se dicen los archivos que cambió.
 */
/** ¿El texto solo dice quién fue («Cambios de X», en cualquiera de los tres idiomas)? */
export const esGenerico = (texto: string, quien?: string) => !!quien && (Object.keys(TEXTOS) as Idioma[]).some((i) => {
  const m = TEXTOS[i]['taller.version.cambios_de']
  return !!m && rellenar(m, { quien }) === texto
})
export function etiquetaPunto(p: PuntoMotor): string {
  if (!esGenerico(p.texto, p.quien) || !p.archivos.length) return p.texto
  const ns = p.archivos.map((a) => nombreDe(a.ruta))
  return ns.length <= 2 ? ns.join(', ') : tr('pantalla-linea-tiempo.puntos.y_mas', { archivos: ns.slice(0, 2).join(', '), n: ns.length - 2 })
}
/** La fecha de una sesión: «Hoy», «Ayer», o el día; con la hora de inicio y fin. */
export function tituloSesion(s: Sesion, ahora = Date.now()): string {
  const dia = (x: number) => new Date(x).toDateString()
  const hora = (x: number) => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(x)
  const d = dia(s.hasta) === dia(ahora) ? tr('pantalla-linea-tiempo.sesion.hoy') : dia(s.hasta) === dia(ahora - 86_400_000) ? tr('pantalla-linea-tiempo.sesion.ayer') : new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short', ...(new Date(s.hasta).getFullYear() !== new Date(ahora).getFullYear() ? { year: 'numeric' } : {}) }).format(s.hasta)
  const h = hora(s.desde) === hora(s.hasta) ? hora(s.hasta) : `${hora(s.desde)}–${hora(s.hasta)}`
  return tr('pantalla-linea-tiempo.sesion.titulo', { dia: d, horas: h })
}
export const horaCorta = (x: number) => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(x)

// ---------------------------------------------------------------- abrir la diferencia de un momento
const corto8 = (h: string) => h.slice(0, 8)
/**
 * Lo que se abre al tocar un elemento, como VS Code: local → «Comparar con el archivo» (ese punto ↔ el archivo de ahora),
 * con el título «a.ts (texto • fecha) ↔ a.ts»; git → «Abrir comparación» (padre ↔ commit), «a.ts (abc12345^) ↔ a.ts (abc12345)».
 * `contraArchivo` en local: falso = «Comparar con la anterior» (punto anterior ↔ ese punto).
 */
export function pedidoDe(app: string, e: Pick<Elemento, 'fuente' | 'id' | 'ruta' | 'titulo' | 'cuando'>, contraArchivo = e.fuente === 'local'): PedidoDif {
  const nombre = nombreDe(e.ruta)
  if (e.fuente === 'local') {
    return contraArchivo
      ? { app, ruta: e.ruta, lado: 'punto', ref: e.id, contraCarpeta: true, titulo: tr('pantalla-linea-tiempo.diff.local', { nombre, texto: e.titulo, fecha: fechaLarga(e.cuando) }) }
      : { app, ruta: e.ruta, lado: 'punto', ref: e.id, titulo: tr('pantalla-linea-tiempo.diff.local_anterior', { nombre, texto: e.titulo, fecha: fechaLarga(e.cuando) }) }
  }
  return { app, ruta: e.ruta, lado: 'commit', ref: e.id, titulo: tr('pantalla-linea-tiempo.diff.git', { nombre, antes: `${corto8(e.id)}^`, ref: corto8(e.id) }) }
}
const nombreDe = (r: string) => r.split('/').pop() || r
