/** Qué renglones cambian de un texto a otro: lo de siempre, lo que se va y lo que llega. */
export interface Renglon { tipo: 'igual' | 'sale' | 'entra'; texto: string }

/** Diferencias por renglón. Lo igual al principio y al final se salta; si lo del medio es enorme, se muestra entero. */
export function diferencias(antes: string, despues: string, tope = 4_000_000): Renglon[] {
  const a = antes.split('\n')
  const b = despues.split('\n')
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  let j = 0
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
  const igual = (xs: string[]) => xs.map((texto): Renglon => ({ tipo: 'igual', texto }))
  const ma = a.slice(i, a.length - j)
  const mb = b.slice(i, b.length - j)
  let medio: Renglon[]
  if (ma.length * mb.length > tope) medio = [...ma.map((texto): Renglon => ({ tipo: 'sale', texto })), ...mb.map((texto): Renglon => ({ tipo: 'entra', texto }))]
  else {
    // la subsecuencia común más larga, contada desde el final
    const n = ma.length
    const m = mb.length
    const t = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
    for (let x = n - 1; x >= 0; x--) for (let y = m - 1; y >= 0; y--) t[x]![y] = ma[x] === mb[y] ? t[x + 1]![y + 1]! + 1 : Math.max(t[x + 1]![y]!, t[x]![y + 1]!)
    medio = []
    let x = 0
    let y = 0
    while (x < n || y < m) {
      if (x < n && y < m && ma[x] === mb[y]) (medio.push({ tipo: 'igual', texto: ma[x]! }), x++, y++)
      else if (x < n && (y >= m || t[x + 1]![y]! >= t[x]![y + 1]!)) (medio.push({ tipo: 'sale', texto: ma[x]! }), x++)
      else (medio.push({ tipo: 'entra', texto: mb[y]! }), y++)
    }
  }
  return [...igual(a.slice(0, i)), ...medio, ...igual(a.slice(a.length - j))]
}

/** Para mirar: lo igual largo se junta en «N renglones iguales», dejando unos pocos alrededor de cada cambio. */
export function resumir(rs: Renglon[], alrededor = 3): (Renglon | { tipo: 'salto'; cuantos: number })[] {
  const cerca = rs.map(() => false)
  rs.forEach((r, k) => {
    if (r.tipo !== 'igual') for (let d = -alrededor; d <= alrededor; d++) if (rs[k + d]) cerca[k + d] = true
  })
  const out: (Renglon | { tipo: 'salto'; cuantos: number })[] = []
  let salto = 0
  rs.forEach((r, k) => {
    if (cerca[k]) {
      if (salto) out.push({ tipo: 'salto', cuantos: salto })
      salto = 0
      out.push(r)
    } else salto++
  })
  if (salto) out.push({ tipo: 'salto', cuantos: salto })
  return out
}
