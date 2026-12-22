/**
 * Exactitud del motor de arquitectura sobre fixtures chicas copiadas de apps reales (solo los archivos necesarios, con
 * su licencia) + la plantilla de Puzel + dos apps sintéticas con nube configurada a mano. Cada una se compara con su
 * esperado escrito a mano (test/arquitectura/esperado). El corpus completo se mide con medir.ts.
 */
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { arquitectura } from '../../src/arquitectura/index'
import { cargarEsperado, comparar, costoAfirmado, emparejar } from './comparar'

const AQUI = dirname(fileURLToPath(import.meta.url))
const FIXTURES = join(AQUI, 'fixtures')
const casos = readdirSync(FIXTURES).filter((d) => existsSync(join(AQUI, 'esperado', `${d}.json`))).sort()

describe('arquitectura: exactitud contra apps reales', () => {
  it('hay al menos 8 fixtures con su esperado', () => {
    expect(casos.length).toBeGreaterThanOrEqual(8)
  })

  for (const id of casos) {
    describe(id, () => {
      const esp = cargarEsperado(join(AQUI, 'esperado', `${id}.json`))
      const dir = join(FIXTURES, id)
      const a = arquitectura(dir, { id, fresco: true })
      const r = comparar(esp, a, dir)

      it('sin errores graves (inventos, servicios perdidos, flujos que no existen, evidencia falsa, nota de consola)', () => {
        expect(r.graves).toEqual([])
      })

      it('encuentra los componentes obligatorios', () => {
        expect(r.componentes.faltan).toEqual([])
      })

      it('todo componente del código trae evidencia que existe', () => {
        for (const c of a.componentes) if (c.origen === 'codigo' || c.origen === 'config') expect(c.evidencia.length, c.id).toBeGreaterThan(0)
      })

      it('encuentra las interacciones obligatorias', () => {
        expect(r.interacciones.faltan).toEqual([])
      })

      it('traza los flujos clave', () => {
        expect(r.flujos.faltan).toEqual([])
      })

      it('despliegue: declarado si el repo lo declara, recomendado si no', () => {
        expect(r.despliegue.detalle).toBe('ok')
      })

      if (esp.consola.esperaNota) {
        it('servicios de nube sin IaC: origen del código y sin región, plan ni costo inventados', () => {
          const m = emparejar(esp, a)
          for (const e of esp.componentes.filter((x) => x.obligatorio && x.coincide.proveedor)) {
            for (const c of m.get(e.id) ?? []) {
              expect(['codigo', 'config'], c.id).toContain(c.origen)
              // una región solo vale si sale del código o la configuración (aparece en alguna evidencia), nunca supuesta
              const region = c.detalle?.region
              if (region && !c.cuenta) expect(c.evidencia.some((ev) => ev.extracto.includes(region)), `${c.id}: región «${region}» sin evidencia`).toBe(true)
            }
          }
          // costo de los servicios de nube inferidos: estimado, desconocido (mes null) o incluido en otra unidad;
          // nunca un monto dado por seguro sin la cuenta
          const nube = new Set(esp.componentes.filter((x) => x.coincide.proveedor).flatMap((x) => (m.get(x.id) ?? []).map((c) => c.id)))
          for (const u of a.despliegue.unidades) if (nube.has(u.componente) && (u.costo.mes ?? 0) > 0) expect(costoAfirmado(u), `${u.componente} costo ${u.costo.mes} sin marcar estimado`).toBe(false)
          expect(a.notas.some((n) => n.tipo === 'consola')).toBe(true)
        })
      }
    })
  }
})
