import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { huella } from '../../src/comprobar/codigo'
import { GUIAS } from '../../src/comprobar/guias'
import { updateEstado } from '../../src/estado'
import { aplicables, rasgosDe, reglas, sondasDe, tipoDe, TIPOS } from '../../src/reglas'
import { esGeneral, fallasDe, formatResumenReglas, GRUPO_UI, GRUPOS_PANTALLA, resumenReglas } from '../../src/ciber/resumen-reglas'
import type { ResumenReglas } from '../../src/ciber/tipos'

const dir = mkdtempSync(join(tmpdir(), 'puzel-ciber-reglas-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

// una app mínima de tienda, con su comprobación ya guardada (fresca por huella: no se corren sondas)
const texto = 'una tienda con carrito, cuentas, pagos y base de datos. GET /api/salud responde 200.'
const rasgos = rasgosDe(texto)
const tipo = tipoDe(texto)
const sondas = await sondasDe(tipo)
const generales = aplicables(rasgos).filter((r) => esGeneral(r.grupo))
const deTipo = reglas().filter((r) => r.grupo === tipo)
const propiasTodas = deTipo.filter((r) => r.cuando.some((k) => rasgos.has(k)))
const claves = [...generales, ...propiasTodas]

function armar(estado: Record<number, 'cumple' | 'falta' | 'no_comprobada'>) {
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'prueba', private: true, type: 'module', scripts: { start: 'node servidor.js' } }))
  writeFileSync(join(dir, 'servidor.js'), 'console.log("app de prueba")\n')
  const version = huella(dir)
  updateEstado(dir, (e) => {
    e.pedidos = [texto]
    e.reglas = Object.fromEntries(claves.map((r) => [r.n, { estado: estado[r.n] ?? 'cumple', detalle: '', version, cumplio: (estado[r.n] ?? 'cumple') === 'cumple' }]))
  })
}

describe('el reparto de grupos', () => {
  it('todos los grupos reales van a la pantalla o son de un tipo de app', () => {
    for (const r of reglas()) if (!Object.hasOwn(GRUPO_UI, r.grupo) && !TIPOS.includes(r.grupo as never)) throw new Error(`grupo sin destino: ${r.grupo}`)
    expect(GRUPOS_PANTALLA).toHaveLength(7)
  })
})

describe('resumenReglas', () => {
  it('agrega por grupo y saca las propias del tipo', async () => {
    const mal = [generales[0]!.n, propiasTodas[0]!.n]
    const mano = generales[1]!.n
    armar({ [mal[0]!]: 'falta', [mal[1]!]: 'falta', [mano]: 'no_comprobada' })
    const r = await resumenReglas(dir)
    expect(r.tipo).toBe('tienda')
    expect(r.nombreTipo).toBe('una tienda')
    expect(r.total).toBe(generales.length + deTipo.length)
    expect(r.na).toBe(deTipo.length - propiasTodas.length)
    // ok + mal + mano sobre las que le tocan (generales + propias aplicables)
    const cuenta = { ok: 0, mal: 0, mano: 0 }
    for (const x of claves) {
      if (mal.includes(x.n)) cuenta.mal++
      else if (x.n === mano) cuenta.mano++
      else cuenta.ok++
    }
    expect([r.ok, r.mal, r.mano]).toEqual([cuenta.ok, cuenta.mal, cuenta.mano])
    // los 7 grupos, con las fallas en el que toca
    expect(r.grupos.map((g) => g.nombre)).toEqual(['Cuentas y sesiones', 'Entradas e inyección', 'Secretos y cifrado', 'Permisos', 'API y límites', 'Privacidad', 'Caché, copia masiva y pruebas'])
    expect(r.grupos.reduce((s, g) => s + g.reglas, 0)).toBe(generales.length)
    const conFalla = r.grupos.find((g) => g.fallan > 0)!
    expect(conFalla.estado).toBe('mal')
    expect(r.grupos.at(-1)!.propuesta).toBe(true)
    // las propias: primero las que fallan, con su prueba
    expect(r.propias[0]!.n).toBe(mal[1])
    expect(r.propias[0]!.tono).toBe('mal')
    expect(r.propias[0]!.prueba.length).toBeGreaterThan(3)
    expect(r.propias.some((p) => p.tono === 'ok')).toBe(true)
    expect(r.propiasTotal).toBeGreaterThanOrEqual(r.propias.length)
    expect(r.comprobando).toBe(false)
    expect(r.cuando).toBeTruthy()
    // las fallas de la terminal
    const fallas = fallasDe(dir)
    expect(fallas.map((f) => f.regla)).toContain(reglas().find((x) => x.n === mal[0])!.regla)
  }, 20_000)

  it('la salida de la terminal, como la lámina', async () => {
    const r = await resumenReglas(dir)
    const t = formatResumenReglas(r, { fallas: fallasDe(dir) })
    expect(t).toContain('└ ')
    expect(t).toContain(' generales y ')
    expect(t).toMatch(/✓ \d+ se cumplen/)
    expect(t).toMatch(/✗ \d+ fallan/)
    expect(t).toMatch(/\? \d+ las tiene que mirar una persona/)
    expect(t).toMatch(/- \d+ no aplican/)
    expect(t).toContain('Reglas propias de una tienda')
    expect(t).toContain('prueba: ')
  })
})

describe('formatResumenReglas (puro)', () => {
  it('la pantalla no espera: con lo guardado al día no comprueba, y si cambió el código comprueba aparte una sola vez', async () => {
    armar({})
    // las que no tienen prueba nunca dejan resultado: no hacen que todo parezca viejo
    updateEstado(dir, (e) => { for (const x of claves) if (e.reglas?.[x.n] && !sondas[x.n]) delete e.reglas[x.n] })
    let veces = 0
    let soltar = () => {}
    const aparte = () => (veces++, new Promise<void>((ok) => (soltar = ok)))
    expect((await resumenReglas(dir, { aparte })).comprobando).toBe(false)
    expect(veces).toBe(0)
    writeFileSync(join(dir, 'nuevo.ts'), 'export const x = 1')
    expect((await resumenReglas(dir, { aparte: null })).comprobando).toBe(false)
    expect((await resumenReglas(dir, { aparte })).comprobando).toBe(true)
    expect((await resumenReglas(dir, { aparte })).comprobando).toBe(true)
    soltar()
    await new Promise((ok) => setTimeout(ok, 20))
    expect((await resumenReglas(dir, { aparte })).comprobando).toBe(false)
    expect(veces).toBe(1)
    rmSync(join(dir, 'nuevo.ts'))
  }, 20_000)
  it('funciona sin caer en la lámina de ejemplo', () => {
    const ejemplo: ResumenReglas = {
      tipo: 'tienda',
      nombreTipo: 'una tienda',
      total: 96,
      ok: 81,
      mal: 2,
      mano: 5,
      na: 8,
      grupos: GRUPOS_PANTALLA.map((g) => ({ nombre: g, resumen: g, reglas: 10, fallan: 0, estado: 'ok' as const })),
      propias: [
        { n: 1, regla: 'Se puede ver el pedido de otra persona', prueba: 'cambiar el 1041 por el 1042', tono: 'mal' },
        { n: 2, regla: 'El total se calcula en el servidor', prueba: 'mandar el precio desde el navegador', tono: 'ok' },
      ],
      propiasTotal: 6,
      comprobando: false,
      cuando: new Date().toISOString(),
    }
    const t = formatResumenReglas(ejemplo, { fallas: [{ regla: 'La caché guarda datos de una sesión', detalle: '' }] })
    expect(t).toContain('96 reglas: 70 generales y 26 de una tienda')
    expect(t).toContain('✓ 81 se cumplen')
    expect(t).toContain('✗ La caché guarda datos de una sesión')
    expect(t).toContain('✗ Se puede ver el pedido de otra persona')
    expect(t).toContain('  prueba: cambiar el 1041 por el 1042')
    expect(t).toContain('Aquí se ven 2 de las 6')
  })
})
