/** Formatos propios de la pestaña de ciberseguridad: la rejilla de 24 celdas, el tiempo mm:ss y el dinero. Nada de fechas ni números fijos en español: el locale lo pone el idioma elegido. */
import type { AvanceAgente, Hallazgo, ResumenAtaque } from './tipos'

export type Celda = AvanceAgente['celdas'][number]

/** La rejilla del artefacto: siempre 24 celdas, las que faltan quedan pendientes. */
export function celdas24(celdas: readonly Celda[]): Celda[] {
  return [...celdas.slice(0, 24), ...Array.from({ length: Math.max(0, 24 - celdas.length) }, () => 'pendiente' as const)]
}

/** «11:24» — los minutos pueden traer decimales (11,4 min → 11:24). */
export function mmsS(minutos: number): string {
  const s = Math.max(0, Math.round(minutos * 60))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** «US$ 0,31» — sin decimales cuando es entero («US$ 2»). */
export function dinero(n: number, loc: string): string {
  const dec = Math.abs(n % 1) > 0.001
  return `US$ ${n.toLocaleString(loc, { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: 2 })}`
}

/** 1240 → «1.240» en español, «1,240» en inglés. Con «always» para que 1.240 lleve el punto, como en el artefacto. */
export function numero(n: number, loc: string): string {
  return n.toLocaleString(loc, { useGrouping: 'always' })
}

/** ¿El ataque sigue andando? Los demás estados son finales. */
export const enMarcha = (x: Pick<ResumenAtaque, 'estado'> | null | undefined): boolean => x?.estado === 'corriendo' || x?.estado === 'preparando'

/** Los que cuentan, los que falta arreglar y los que la persona dijo que no son una falla (esos van al final y no se cuentan). */
export function repartir(hs: readonly Hallazgo[]): { cuentan: Hallazgo[]; pendientes: Hallazgo[]; descartados: Hallazgo[] } {
  const cuentan = hs.filter((h) => h.estado !== 'descartado')
  return { cuentan, pendientes: cuentan.filter((h) => h.estado === 'nuevo'), descartados: hs.filter((h) => h.estado === 'descartado') }
}

/** «https://MiTienda.com/algo» → «mitienda.com»: el motor pide el dominio solo. */
export const soloDominio = (x: string): string => x.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '')

/** Lo que hay que poner para demostrar que el dominio es de la persona, sacado del detalle que manda el motor. */
export function pruebaDominio(detalle: string, dominio: string): { nombre: string; texto: string; archivo: string } | null {
  const texto = /puzel-verifica-[0-9a-f]+/.exec(detalle)?.[0]
  return texto ? { nombre: `_puzel.${dominio}`, texto, archivo: `https://${dominio}/.well-known/${texto}.txt` } : null
}
