import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cargarConexiones, resumenConexiones, validarConexiones } from '../src/conexiones'
import { PUZEL_ROOT } from '../src/paths'

const base = {
  id: 'ejemplo', nombre: 'Ejemplo', categoria: 'pagos', paises: ['CL'], que_hace: 'Cobra con tarjeta en Chile.',
  acceso: ['api_clave'], pruebas: { gratis: 'si', como: 'Claves de prueba.' }, requisitos: 'Cuenta.', docs: 'https://ejemplo.cl/docs',
  condiciones: 'Términos.', verificado: 'si', fuentes: ['https://ejemplo.cl/docs'],
  logo: { estado: 'pedir', regla: 'Sin página de marca.', fuente: null, archivo: null },
}
const cat = (...conexiones: unknown[]) => ({ revisado: '2026-12-21', aviso: 'x', conexiones })

describe('catálogo de conexiones', () => {
  it('el archivo real es válido', () => {
    const c = cargarConexiones()
    const r = resumenConexiones(c)
    expect(r.total).toBeGreaterThanOrEqual(50)
    for (const id of ['whatsapp-business', 'mercado-pago', 'transbank-webpay', 'n8n', 'azure', 'openrouter', 'cardda', 'redsys']) {
      expect(c.conexiones.some((x) => x.id === id), id).toBe(true)
    }
  })

  it('GitHub Models figura como retirado y no cuenta como activo', () => {
    const c = cargarConexiones()
    expect(c.conexiones.find((x) => x.id === 'github-models')?.estado).toBe('retirado')
    expect(resumenConexiones(c).activas).toBe(c.conexiones.length - 1)
  })

  it('acepta una conexión bien hecha', () => {
    expect(validarConexiones(cat(base))).toEqual([])
  })

  it('rechaza ids repetidos, países mezclados y categorías inventadas', () => {
    expect(validarConexiones(cat(base, base))).toContain('ejemplo: id repetido')
    expect(validarConexiones(cat({ ...base, paises: ['global', 'CL'] })).join()).toMatch(/global/)
    expect(validarConexiones(cat({ ...base, paises: ['chile'] })).join()).toMatch(/ISO/)
    expect(validarConexiones(cat({ ...base, categoria: 'juegos' })).length).toBeGreaterThan(0)
  })

  it('un logo permitido necesita página de marca y archivo', () => {
    const p = validarConexiones(cat({ ...base, logo: { estado: 'permitido', regla: 'ok ok', fuente: null, archivo: null } }))
    expect(p.join()).toMatch(/fuente/)
    expect(p.join()).toMatch(/archivo/)
  })

  it('MCP sin dónde, http sin s y «verificado» con datos sin confirmar se rechazan', () => {
    expect(validarConexiones(cat({ ...base, acceso: ['mcp_remoto'] })).join()).toMatch(/campo mcp/)
    expect(validarConexiones(cat({ ...base, docs: 'http://ejemplo.cl' })).join()).toMatch(/https/)
    expect(validarConexiones(cat({ ...base, requisitos: 'Cuenta (sin confirmar).' })).join()).toMatch(/sin confirmar/)
  })

  it('las alternativas deben existir en el catálogo, estar activas y no repetirse', () => {
    const otra = { ...base, id: 'agregador', nombre: 'Agregador' }
    const retirada = { ...base, id: 'vieja', nombre: 'Vieja', estado: 'retirado' }
    expect(validarConexiones(cat({ ...base, alternativas: ['agregador'] }, otra))).toEqual([])
    expect(validarConexiones(cat({ ...base, alternativas: ['no-existe'] })).join()).toMatch(/no-existe.*no está en el catálogo/)
    expect(validarConexiones(cat({ ...base, alternativas: ['ejemplo'] })).join()).toMatch(/sí misma/)
    expect(validarConexiones(cat({ ...base, alternativas: ['agregador', 'agregador'] }, otra)).join()).toMatch(/repetida/)
    expect(validarConexiones(cat({ ...base, alternativas: ['vieja'] }, retirada)).join()).toMatch(/retirada/)
    expect(validarConexiones(cat({ ...base, alternativas: [] })).length).toBeGreaterThan(0)
  })

  it('las conexiones con contrato de empresa del archivo real explican qué pedir', () => {
    for (const c of cargarConexiones().conexiones.filter((x) => x.estado === 'activo' && x.acceso.includes('acuerdo_comercial'))) {
      expect(c.requisitos.length, c.id).toBeGreaterThan(15)
    }
  })

  it('los couriers chilenos y españoles sin API pública muestran por dónde usarlos mientras tanto', () => {
    const c = cargarConexiones().conexiones
    const alt = (id: string) => c.find((x) => x.id === id)?.alternativas ?? []
    expect(alt('chilexpress')).toEqual(expect.arrayContaining(['shipit', 'enviame', 'envia-com']))
    for (const id of ['starken', 'blue-express', 'correos-de-chile', 'estafeta', 'seur', 'correos-espana']) expect(alt(id).length, id).toBeGreaterThan(0)
    expect(c.find((x) => x.id === 'chilexpress')?.requisitos).toMatch(/soporteintegraciones@chilexpress\.cl/)
  })

  it('si hay traducción de los requisitos, la versión en español es la misma del catálogo', () => {
    const es = JSON.parse(readFileSync(join(PUZEL_ROOT, 'data', 'idiomas', 'es', 'conexiones-catalogo.json'), 'utf8')) as Record<string, string>
    for (const c of cargarConexiones().conexiones) {
      const k = (campo: string) => `conexiones.cat.${c.id.replace(/-/g, '_')}.${campo}`
      if (es[k('requisitos')]) expect([c.id, es[k('requisitos')]]).toEqual([c.id, c.requisitos])
      if (es[k('como_probar')]) expect([c.id, es[k('como_probar')]]).toEqual([c.id, c.pruebas.como])
      if (es[k('condiciones')]) expect([c.id, es[k('condiciones')]]).toEqual([c.id, c.condiciones])
    }
  })
})
