/**
 * Mide el motor de arquitectura contra el corpus completo (no corre en vitest: necesita los repos clonados).
 *
 *   npx tsx test/arquitectura/medir.ts <carpeta-con-clones> [salida.json]
 *
 * <carpeta-con-clones> tiene un clon por repo con el nombre «dueño_repo» (git clone --depth 1 en el commit del
 * esperado). Los casos sin repo (plantilla de Puzel y sintéticos) se leen de test/arquitectura/fixtures.
 * Imprime una tabla en Markdown y, si se pide, guarda el detalle en JSON.
 */
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { arquitectura } from '../../src/arquitectura/index'
import { cargarEsperado, comparar, type Resultado } from './comparar'

const AQUI = dirname(fileURLToPath(import.meta.url))
const [clones, salida] = process.argv.slice(2)
if (!clones) {
  console.error('uso: medir.ts <carpeta-con-clones> [salida.json]')
  process.exit(2)
}

const resultados: (Resultado & { repo: string; ms: number })[] = []
for (const f of readdirSync(join(AQUI, 'esperado')).filter((x) => x.endsWith('.json')).sort()) {
  const esp = cargarEsperado(join(AQUI, 'esperado', f))
  const enClon = join(clones, esp.repo.replace('/', '_'))
  const dir = existsSync(enClon) ? enClon : join(AQUI, 'fixtures', esp.id)
  if (!existsSync(dir)) {
    console.error(`sin carpeta para ${esp.id}`)
    continue
  }
  const t = Date.now()
  try {
    const a = arquitectura(dir, { id: esp.id, fresco: true })
    resultados.push({ ...comparar(esp, a, dir), repo: esp.repo, ms: Date.now() - t })
  } catch (e) {
    const vacio = { ok: [], faltan: [], sobran: [], total: 0 }
    resultados.push({ id: esp.id, repo: esp.repo, ms: Date.now() - t, precision: 0, exhaustividad: 0, componentes: { ...vacio, faltanOpcionales: [], evidenciaCoincide: 0, total: esp.componentes.length }, interacciones: { ...vacio, protocoloMal: [], total: esp.interacciones.length }, flujos: { ...vacio, total: esp.flujos.length }, despliegue: { ok: false, detalle: 'el motor falló' }, graves: [{ tipo: 'invento', detalle: `el motor se cayó: ${(e as Error).message.split('\n')[0]}` }] })
  }
}

const pct = (x: number) => `${Math.round(x * 100)}%`
console.log('| app | componentes ok/oblig. | faltan | sobran | interacciones ok | flujos ok | flujos sobran | despliegue | graves |')
console.log('|---|---|---|---|---|---|---|---|---|')
for (const r of resultados) {
  console.log(`| ${r.id} | ${r.componentes.ok.length}/${r.componentes.total} (${pct(r.exhaustividad)}) | ${r.componentes.faltan.length} | ${r.componentes.sobran.length} | ${r.interacciones.ok.length}/${r.interacciones.total} | ${r.flujos.ok.length}/${r.flujos.total} | ${r.flujos.sobran.length} | ${r.despliegue.ok ? 'ok' : 'mal'} | ${r.graves.length} |`)
}
const n = resultados.length
const media = (f: (r: Resultado) => number) => resultados.reduce((s, r) => s + f(r), 0) / Math.max(1, n)
console.log(`\nprecisión media ${pct(media((r) => r.precision))} · exhaustividad media ${pct(media((r) => r.exhaustividad))} · graves ${resultados.reduce((s, r) => s + r.graves.length, 0)}`)
if (salida) writeFileSync(salida, JSON.stringify(resultados, null, 1))
