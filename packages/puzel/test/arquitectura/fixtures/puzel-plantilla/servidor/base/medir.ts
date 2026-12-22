/** Prueba de carga que se puede repetir: `npm run medir` con la app corriendo. Compara el resultado antes y después de un cambio. */
const url = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`
const rutas = (process.argv[2] ?? '/,/api/salud,/api/terminos').split(',')
const [segundos, personas] = [Number(process.env.SEGUNDOS ?? 3), Number(process.env.PERSONAS ?? 20)]
for (const r of rutas) {
  const ms: number[] = []
  let fallas = 0
  const fin = performance.now() + segundos * 1000
  await Promise.all(Array.from({ length: personas }, async () => {
    while (performance.now() < fin) {
      const t = performance.now()
      const x = await fetch(url + r).catch(() => null)
      await x?.arrayBuffer()
      if (!x || x.status >= 500) fallas++
      else if (x.status !== 429) ms.push(performance.now() - t)
      if (x?.status === 429) await new Promise((ok) => setTimeout(ok, 200))
    }
  }))
  ms.sort((a, b) => a - b)
  const p = (n: number) => (ms[Math.floor(ms.length * n)] ?? 0).toFixed(1)
  console.log(`${r}: ${Math.round(ms.length / segundos)} solicitudes por segundo, mitad en ${p(0.5)} ms, 95 % en ${p(0.95)} ms, fallas ${fallas}`)
}
export {}
