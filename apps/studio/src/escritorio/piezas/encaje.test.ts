import { describe, expect, it } from 'vitest'
import { alcance, area, columnas, dentro, encajar, MEDIDAS, tamano, type Punto, type Trazo } from './encaje'

const m = MEDIDAS
const A = alcance() + 0.5
/** Cuántas piezas contienen el punto (mirando solo las de su celda y alrededor). */
function cuantas(p: Punto, ts: Trazo[], cols: number) {
  const f = Math.floor(p[1] / m.h), c = Math.floor(p[0] / m.w)
  let k = 0
  for (let df = -1; df <= 1; df++) for (let dc = -1; dc <= 1; dc++) {
    const cc = c + dc, ff = f + df
    const t = cc >= 0 && cc < cols && ff >= 0 ? ts[ff * cols + cc] : undefined
    if (t && p[0] >= t.x - A && p[0] <= t.x + m.w + A && p[1] >= t.y - A && p[1] <= t.y + m.h + A && dentro(p, t.puntos)) k++
  }
  return k
}
const enCelda = (p: Punto, n: number, cols: number) => {
  const f = Math.floor(p[1] / m.h), c = Math.floor(p[0] / m.w)
  return p[0] >= 0 && p[1] >= 0 && c < cols && f * cols + c < n
}

describe('columnas', () => {
  it('va de 1 a 6 y nunca deja columnas vacías', () => {
    for (let n = 1; n <= 30; n++) {
      const c = columnas(n)
      expect(c).toBeGreaterThanOrEqual(1)
      expect(c).toBeLessThanOrEqual(Math.min(6, n))
    }
    expect(columnas(1)).toBe(1)
    expect(columnas(9)).toBe(3)
    expect(columnas(30)).toBe(6)
  })
})

describe('encajar', () => {
  it('la lengüeta cabe: no alcanza las lengüetas de los otros lados', () => {
    expect(alcance()).toBeLessThan(m.w / 2 - m.r)
    expect(alcance()).toBeLessThan(m.h / 2 - m.r)
  })

  for (let n = 1; n <= 30; n++) {
    for (const cols of new Set([columnas(n), 1, 2, Math.min(n, 6)])) {
      it(`${n} piezas en ${cols} columnas: bordes de acuerdo, sin huecos ni choques`, () => {
        const ts = encajar(n, cols)
        expect(ts).toHaveLength(n)
        const en = (f: number, c: number) => ts.find((t) => t.fila === f && t.col === c)
        for (const t of ts) {
          // bordes de afuera rectos, compartidos con lengüeta en sentidos opuestos
          const der = en(t.fila, t.col + 1), aba = en(t.fila + 1, t.col)
          expect(t.lados.der === 0).toBe(!der)
          expect(t.lados.abajo === 0).toBe(!aba)
          if (der) expect(der.lados.izq).toBe(-t.lados.der)
          if (aba) expect(aba.lados.arriba).toBe(-t.lados.abajo)
          if (t.col === 0) expect(t.lados.izq).toBe(0)
          if (t.fila === 0) expect(t.lados.arriba).toBe(0)
          // el borde compartido es la misma curva, recorrida al revés
          if (der) {
            const mio = t.puntos.filter(([x]) => Math.abs(x - (t.x + m.w)) <= alcance() + 0.01 && x > t.x + m.w / 2)
            const suyo = der.puntos.filter(([x]) => Math.abs(x - der.x) <= alcance() + 0.01 && x < der.x + m.w / 2)
            expect(new Set(mio.map((p) => p.join()))).toEqual(new Set(suyo.map((p) => p.join())))
          }
          // el polígono es simple y en sentido horario
          expect(area(t.puntos)).toBeGreaterThan(0)
        }
        // lo que sale de una entra en otra: el área total es la de las celdas
        const total = ts.reduce((s, t) => s + area(t.puntos), 0)
        expect(Math.abs(total - n * m.w * m.h) / (n * m.w * m.h)).toBeLessThan(1e-3)
        // muestreo: fino alrededor de cada lengüeta, grueso en el resto
        const zonas: Punto[] = []
        const paso = 2.3
        const a = alcance() + 3
        for (const t of ts) {
          const centros: Punto[] = []
          if (t.lados.der) centros.push([t.x + m.w, t.y + m.h / 2])
          if (t.lados.abajo) centros.push([t.x + m.w / 2, t.y + m.h])
          for (const [cx, cy] of centros) for (let x = cx - a; x <= cx + a; x += paso) for (let y = cy - a; y <= cy + a; y += paso) zonas.push([x + 0.013, y + 0.007])
        }
        const { ancho, alto } = tamano(n, cols)
        expect(ancho).toBe(Math.min(n, cols) * m.w)
        for (let x = 1.3; x < ancho + 20; x += 13.1) for (let y = 1.1; y < alto + 20; y += 12.7) zonas.push([x, y])
        for (const p of zonas) {
          const k = cuantas(p, ts, cols)
          // ajustar por puntos justo sobre una línea (el muestreo los evita, pero por si acaso con tolerancia 0)
          expect(k, `punto ${p.map((v) => v.toFixed(2))}`).toBe(enCelda(p, n, cols) ? 1 : 0)
        }
      }, 30_000)
    }
  }

  it('el SVG dibuja exactamente los puntos probados', () => {
    const [t] = encajar(4, 2)
    expect(t!.d.startsWith(`M${t!.puntos[0]!.join(' ')}`)).toBe(true)
    expect(t!.d.split('L')).toHaveLength(t!.puntos.length)
  })
})
