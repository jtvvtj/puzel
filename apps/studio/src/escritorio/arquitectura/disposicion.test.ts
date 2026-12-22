import { describe, expect, it } from 'vitest'
import { entradaDe } from './armar'
import { disponer, enCamino, limpiar, type Disposicion, type Entrada } from './disposicion'
import { EJEMPLOS, grande, next, plantilla, worker } from './fixtures'
import { FRANJAS, prefijoComun, type Franja } from './modelo'

interface Caja { x: number; y: number; w: number; h: number }
const choca = (a: Caja, b: Caja, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m
/** ¿El tramo recto pasa por DENTRO de la caja? (tocar el borde, como al llegar a ella, no cuenta) */
function cruza(p: { x: number; y: number }, q: { x: number; y: number }, c: Caja) {
  const e = 0.5
  if (p.y === q.y) return p.y > c.y + e && p.y < c.y + c.h - e && Math.max(p.x, q.x) > c.x + e && Math.min(p.x, q.x) < c.x + c.w - e
  return p.x > c.x + e && p.x < c.x + c.w - e && Math.max(p.y, q.y) > c.y + e && Math.min(p.y, q.y) < c.y + c.h - e
}

function revisar(d: Disposicion) {
  // tarjetas sin superponerse (con aire de 8 px)
  for (let i = 0; i < d.tarjetas.length; i++) for (let j = i + 1; j < d.tarjetas.length; j++) expect(choca(d.tarjetas[i]!, d.tarjetas[j]!, 8), `${d.tarjetas[i]!.id} / ${d.tarjetas[j]!.id}`).toBe(false)
  // dentro del lienzo y de su franja
  for (const t of d.tarjetas) {
    expect(t.x).toBeGreaterThanOrEqual(0)
    expect(t.y).toBeGreaterThanOrEqual(d.cabecera)
    expect(t.x + t.w).toBeLessThanOrEqual(d.w)
    expect(t.y + t.h).toBeLessThanOrEqual(d.h)
    const f = d.franjas.find((x) => x.franja === t.franja)!
    expect(t.x).toBeGreaterThanOrEqual(f.x)
    expect(t.x + t.w).toBeLessThanOrEqual(f.x + f.w)
  }
  for (const f of d.flechas) {
    // ortogonales, de borde a borde
    for (let i = 1; i < f.puntos.length; i++) {
      const p = f.puntos[i - 1]!
      const q = f.puntos[i]!
      expect(p.x === q.x || p.y === q.y, `${f.id} tramo ${i}`).toBe(true)
      // ningún tramo cruza una tarjeta
      for (const t of d.tarjetas) expect(cruza(p, q, t), `${f.id} cruza ${t.id}`).toBe(false)
    }
    const de = d.tarjetas.find((t) => t.id === f.de)!
    const a = d.tarjetas.find((t) => t.id === f.a)!
    const p0 = f.puntos[0]!
    const pn = f.puntos[f.puntos.length - 1]!
    expect(p0.x === de.x || p0.x === de.x + de.w).toBe(true)
    expect(p0.y).toBeGreaterThan(de.y)
    expect(p0.y).toBeLessThan(de.y + de.h)
    expect(pn.x === a.x || pn.x === a.x + a.w).toBe(true)
    expect(pn.y).toBeGreaterThan(a.y)
    expect(pn.y).toBeLessThan(a.y + a.h)
  }
  // dos flechas que no son del mismo haz nunca van una encima de la otra
  const tramos = d.flechas.flatMap((f) => f.puntos.slice(1).map((q, i) => ({ f, p: f.puntos[i]!, q })))
  for (let i = 0; i < tramos.length; i++)
    for (let j = i + 1; j < tramos.length; j++) {
      const a = tramos[i]!
      const b = tramos[j]!
      if (a.f === b.f || (a.f.a === b.f.a && a.f.estilo === b.f.estilo)) continue
      const hz = a.p.y === a.q.y && b.p.y === b.q.y && a.p.y === b.p.y
      const vt = a.p.x === a.q.x && b.p.x === b.q.x && a.p.x === b.p.x
      if (!hz && !vt) continue
      const k = hz ? 'x' : 'y'
      const pisa = Math.min(Math.max(a.p[k], a.q[k]), Math.max(b.p[k], b.q[k])) - Math.max(Math.min(a.p[k], a.q[k]), Math.min(b.p[k], b.q[k]))
      expect(pisa, `${a.f.id} pisa ${b.f.id}`).toBeLessThanOrEqual(1)
    }
  // etiquetas: no tapan tarjetas ni a otras etiquetas
  const et = d.flechas.flatMap((f) => (f.etiqueta ? [f.etiqueta] : []))
  for (const e of et) for (const t of d.tarjetas) expect(choca(e, t), `${e.texto} tapa ${t.id}`).toBe(false)
  for (let i = 0; i < et.length; i++) for (let j = i + 1; j < et.length; j++) expect(choca(et[i]!, et[j]!), `${et[i]!.texto} / ${et[j]!.texto}`).toBe(false)
}

const barajar = <T,>(xs: T[], semilla: number) => {
  const out = [...xs]
  let s = semilla
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

describe('disposición del diseño del sistema', () => {
  for (const [nombre, f] of Object.entries(EJEMPLOS)) {
    it(`${nombre}: sin superposiciones ni flechas que crucen tarjetas`, () => {
      revisar(disponer(entradaDe(f(), [])))
    })
  }

  it('con 3 piezas queda chica y en franjas en orden', () => {
    const m = plantilla()
    m.componentes = m.componentes.slice(0, 3)
    const d = disponer(entradaDe(m, []))
    revisar(d)
    expect(d.tarjetas).toHaveLength(3)
    expect(d.franjas.map((f) => f.franja)).toEqual(['clientes', 'servidor', 'datos'])
    expect(d.w).toBeLessThan(1100)
    // las tres en la misma fila: el pedido va derecho
    expect(new Set(d.tarjetas.map((t) => t.fila)).size).toBe(1)
    const f = d.flechas.find((x) => x.de === 'cliente:navegador')!
    expect(f.puntos).toHaveLength(2)
  })

  it('con 40 piezas agrupa («N más») y no se superpone; al expandir muestra todas', () => {
    const e = entradaDe(grande(40), [])
    const d = disponer(e)
    revisar(d)
    const grupos = d.tarjetas.filter((t) => t.grupo)
    expect(grupos.length).toBeGreaterThan(0)
    expect(d.tarjetas.length).toBeLessThan(40)
    // todo componente queda en alguna tarjeta
    for (const c of e.componentes) expect(d.tarjetas.some((t) => t.id === d.donde[c.id])).toBe(true)
    const total = d.tarjetas.reduce((n, t) => n + (t.grupo?.length ?? 1), 0)
    expect(total).toBe(40)
    const todas = disponer({ ...e, expandidas: FRANJAS as Franja[] })
    revisar(todas)
    expect(todas.tarjetas).toHaveLength(40)
  })

  it('es determinista: mismo resultado aunque los datos lleguen en otro orden', () => {
    for (const f of [next, worker, () => grande(40)]) {
      const e = entradaDe(f(), [])
      const a = disponer(e)
      expect(disponer(e)).toEqual(a)
      for (const s of [1, 7, 42]) {
        const b: Entrada = { ...e, componentes: barajar(e.componentes, s), interacciones: barajar(e.interacciones, s + 1) }
        expect(disponer(b)).toEqual(a)
      }
    }
  })

  it('los haces llevan una sola etiqueta: varias flechas al mismo destino con el mismo protocolo', () => {
    const d = disponer(entradaDe(worker(), []))
    const aPg = d.flechas.filter((f) => f.a === 'datos:postgres')
    expect(aPg.length).toBe(3)
    expect(aPg.filter((f) => f.etiqueta).length).toBe(1)
    // y terminan en el mismo punto
    expect(new Set(aPg.map((f) => JSON.stringify(f.puntos.at(-1))))).toHaveProperty('size', 1)
  })

  it('el webhook que vuelve (de terceros al servidor) entra por la derecha', () => {
    const d = disponer(entradaDe(next(), []))
    const w = d.flechas.find((f) => f.de === 'terceros:stripe')!
    const api = d.tarjetas.find((t) => t.id === 'servidor:api')!
    expect(w.puntos.at(-1)!.x).toBe(api.x + api.w)
    expect(w.estilo).toBe('asincrona')
  })

  it('guarda el estilo: falta conectar gana a asíncrona', () => {
    const d = disponer(entradaDe(plantilla(), []))
    expect(d.flechas.find((f) => f.a === 'terceros:resend')!.estilo).toBe('falta')
  })

  it('aguanta 0 y 1 componente', () => {
    const vacio = disponer({ componentes: [], interacciones: [] })
    expect(vacio.tarjetas).toHaveLength(0)
    const uno = disponer({ componentes: [{ id: 'a', franja: 'servidor', peso: 0, nombre: 'A' }], interacciones: [{ id: 'x', de: 'a', a: 'zz', estilo: 'sincrona', etiqueta: 'SQL' }] })
    expect(uno.tarjetas).toHaveLength(1)
    expect(uno.flechas).toHaveLength(0)
  })

  it('muchas flechas entre muchas franjas siguen sin cruzar tarjetas (60 piezas, todo expandido)', () => {
    revisar(disponer({ ...entradaDe(grande(60), []), expandidas: [...FRANJAS] }))
  })
})

describe('utilidades', () => {
  it('limpiar quita puntos repetidos y colineales', () => {
    expect(limpiar([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }])).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }])
  })
  it('enCamino recorre la flecha', () => {
    expect(enCamino([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], 0.75)).toEqual({ x: 10, y: 5 })
  })
  it('prefijoComun', () => {
    expect(prefijoComun(['/api/pedidos', '/api/clientes/:id'])).toBe('/api')
    expect(prefijoComun(['/a', '/b'])).toBe('')
  })
})
