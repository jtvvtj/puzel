/**
 * Web empresarial con la app encendida: las reglas en vivo (perfiles/empresa/reglas.ts) contra servidores de mentira que
 * hablan como Dolibarr, InvenTree, Odoo, Twenty y ERPNext, en versión buena y con fallas plantadas. Sin Docker.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { NoSabe, quiere, type Adaptador } from '../src/perfiles/empresa/adaptador'
import { adaptadorDolibarr } from '../src/perfiles/empresa/dolibarr'
import { Instancia } from '../src/perfiles/empresa/docker'
import { adaptadorErpnext } from '../src/perfiles/empresa/erpnext'
import { empresaEnVivo } from '../src/perfiles/empresa/index'
import { adaptadorInventree } from '../src/perfiles/empresa/inventree'
import { adaptadorOdoo } from '../src/perfiles/empresa/odoo'
import { juntar, partirNumero, reglasVivo, revisarNumeros, type Arranque } from '../src/perfiles/empresa/reglas'
import { sistemaDe } from '../src/perfiles/empresa/sistema'
import { adaptadorTwenty } from '../src/perfiles/empresa/twenty'
import { revisarPerfil } from '../src/perfiles/index'
import type { ReglaPerfil } from '../src/perfiles/tipos'
import { Nucleo, type Fallas } from './perfiles/empresa/nucleo'
import { dolibarrFalso, erpnextFalso, inventreeFalso, odooFalso, servir, twentyFalso } from './perfiles/empresa/servidores'

const cerrar: (() => Promise<void>)[] = []
const carpetas: string[] = []
afterEach(async () => {
  for (const c of cerrar.splice(0)) await c()
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})
const ARRANQUE: Arranque = { ok: true, ms: 1200, como: 'servidor de mentira', admin: 'el administrador de siempre' }
const estados = (rs: ReglaPerfil[]) => Object.fromEntries(rs.map((x) => [x.id, x.estado]))
const admin = { login: 'admin', clave: 'clave-admin' }

type Sistema = 'dolibarr' | 'inventree' | 'odoo' | 'twenty' | 'erpnext'
async function armar(sistema: Sistema, f: Fallas = {}): Promise<{ ad: Adaptador; n: Nucleo }> {
  const n = new Nucleo(f, sistema === 'odoo' ? 'INV/2026/' : 'FA2612-', sistema === 'dolibarr')
  const respaldo = { respaldar: async () => n.respaldar(), restaurar: async () => n.restaurar() }
  if (sistema === 'dolibarr') {
    const { h, consola } = dolibarrFalso(n)
    const s = await servir(h)
    cerrar.push(s.cerrar)
    return { n, ad: adaptadorDolibarr({ base: s.base, admin, consola, respaldo }) }
  }
  const h = { inventree: inventreeFalso, odoo: odooFalso, twenty: twentyFalso, erpnext: erpnextFalso }[sistema](n).h
  const s = await servir(h)
  cerrar.push(s.cerrar)
  if (sistema === 'inventree') return { n, ad: adaptadorInventree({ base: s.base, admin, respaldo }) }
  if (sistema === 'odoo') return { n, ad: adaptadorOdoo({ base: s.base, db: 'puzel', admin, respaldo }) }
  if (sistema === 'twenty') return { n, ad: adaptadorTwenty({ base: s.base, admin: { email: 'admin', clave: admin.clave }, respaldo }) }
  return { n, ad: adaptadorErpnext({ base: s.base, admin, respaldo }) }
}
const correr = async (sistema: Sistema, f: Fallas = {}) => reglasVivo((await armar(sistema, f)).ad, ARRANQUE)

describe('reglas en vivo con servidores de mentira', () => {
  it('Dolibarr bueno: cumple lo que mide; sin ruta de salud pública y sin historial de antes y después (como el real)', async () => {
    const e = estados(await correr('dolibarr'))
    expect(e).toMatchObject({ 'WEB-01': 'cumple', 'WEB-02': 'cumple', 'WEB-05': 'falta', 'WEB-06': 'cumple', 'WEB-07': 'cumple', 'WEB-08': 'cumple', 'WEB-10': 'sin-medir', 'WEB-11': 'cumple', 'WEB-13': 'cumple', 'WEB-15': 'falta', 'WEB-20': 'cumple', 'WEB-21': 'cumple', 'WEB-29': 'cumple', 'WEB-43': 'cumple' })
  })
  it('Dolibarr malo: borra lo emitido, repite números en paralelo, muestra lo ajeno y lista sin sesión', async () => {
    const rs = await correr('dolibarr', { borraEmitida: true, numeraEnCarrera: true, muestraAjenos: true, sinSesionVe: true })
    expect(estados(rs)).toMatchObject({ 'WEB-06': 'falta', 'WEB-08': 'falta', 'WEB-20': 'falta', 'WEB-21': 'falta' })
    expect(rs.find((x) => x.id === 'WEB-21')!.detalle).toMatch(/repitieron/)
    expect(rs.find((x) => x.id === 'WEB-08')!.detalle).toMatch(/leerlo, cambiarlo y borrarlo/)
  })
  it('InvenTree bueno: lo de facturas, multiempresa y «solo lo mío» no aplica', async () => {
    const rs = await correr('inventree')
    expect(estados(rs)).toMatchObject({ 'WEB-05': 'cumple', 'WEB-06': 'cumple', 'WEB-07': 'cumple', 'WEB-08': 'sin-medir', 'WEB-10': 'sin-medir', 'WEB-11': 'cumple', 'WEB-13': 'cumple', 'WEB-15': 'sin-medir', 'WEB-20': 'sin-medir', 'WEB-21': 'sin-medir', 'WEB-29': 'cumple', 'WEB-43': 'cumple' })
    expect(rs.find((x) => x.id === 'WEB-20')!.detalle).toMatch(/^No aplica/)
  })
  it('InvenTree malo: recorta el stock sin avisar, la sesión sigue tras desactivar, la salud filtra datos y el limitado crea usuarios', async () => {
    const e = estados(await correr('inventree', { recortaStock: true, permisoNoSeQuita: true, saludFiltra: true, limitadoHaceAdmin: true }))
    expect(e).toMatchObject({ 'WEB-05': 'falta', 'WEB-07': 'falta', 'WEB-11': 'falta', 'WEB-29': 'falta' })
  })
  it('Odoo bueno: cumple todo lo que mide, multiempresa incluida', async () => {
    const e = estados(await correr('odoo'))
    expect(e).toMatchObject({ 'WEB-05': 'cumple', 'WEB-06': 'cumple', 'WEB-07': 'cumple', 'WEB-08': 'sin-medir', 'WEB-10': 'cumple', 'WEB-11': 'cumple', 'WEB-13': 'cumple', 'WEB-15': 'cumple', 'WEB-20': 'cumple', 'WEB-21': 'cumple', 'WEB-29': 'cumple', 'WEB-43': 'cumple' })
  })
  it('Odoo malo: mezcla empresas, deja escalar permisos, cambia lo emitido, sin historial, stock en carrera y números gastados', async () => {
    const rs = await correr('odoo', { mezclaEmpresas: true, escalaPermisos: true, editaEmitida: true, sinHistorial: true, stockEnCarrera: true, gastaNumero: true })
    expect(estados(rs)).toMatchObject({ 'WEB-10': 'falta', 'WEB-13': 'falta', 'WEB-15': 'falta', 'WEB-20': 'falta', 'WEB-21': 'falta', 'WEB-29': 'falta' })
    expect(rs.find((x) => x.id === 'WEB-21')!.detalle).toMatch(/saltos/)
    expect(rs.find((x) => x.id === 'WEB-20')!.detalle).toMatch(/cambiarle el monto/)
  })
  it('Twenty bueno: CRM sin facturas ni stock; los espacios de trabajo no se mezclan', async () => {
    const e = estados(await correr('twenty'))
    expect(e).toMatchObject({ 'WEB-05': 'cumple', 'WEB-06': 'cumple', 'WEB-07': 'cumple', 'WEB-10': 'cumple', 'WEB-11': 'cumple', 'WEB-13': 'sin-medir', 'WEB-15': 'cumple', 'WEB-20': 'sin-medir', 'WEB-21': 'sin-medir', 'WEB-29': 'sin-medir', 'WEB-43': 'cumple' })
  })
  it('Twenty malo: mezcla espacios, el miembro crea llaves de admin, el respaldo pierde clientes y lista sin sesión', async () => {
    const e = estados(await correr('twenty', { mezclaEmpresas: true, limitadoHaceAdmin: true, respaldoPierde: true, sinSesionVe: true }))
    expect(e).toMatchObject({ 'WEB-06': 'falta', 'WEB-07': 'falta', 'WEB-10': 'falta', 'WEB-43': 'falta' })
  })
  it('ERPNext bueno y malo (borra lo emitido, stock negativo, sin historial)', async () => {
    expect(estados(await correr('erpnext'))).toMatchObject({ 'WEB-05': 'cumple', 'WEB-06': 'cumple', 'WEB-07': 'cumple', 'WEB-08': 'sin-medir', 'WEB-10': 'sin-medir', 'WEB-11': 'cumple', 'WEB-13': 'sin-medir', 'WEB-15': 'cumple', 'WEB-20': 'cumple', 'WEB-21': 'cumple', 'WEB-29': 'cumple', 'WEB-43': 'cumple' })
    expect(estados(await correr('erpnext', { borraEmitida: true, stockNegativo: true, sinHistorial: true }))).toMatchObject({ 'WEB-15': 'falta', 'WEB-20': 'falta', 'WEB-29': 'falta' })
  })
})

describe('un adaptador que no sabe o que se rompe nunca da «cumple»', () => {
  it('sin acciones: todo sin medir con el motivo (salvo el arranque, que ya se midió)', async () => {
    const ad: Adaptador = { sistema: 'Prueba', clase: 'erp', base: 'http://127.0.0.1:9', entrada: '/', salud: [], privadas: [], noAplica: {}, acciones: {} }
    const rs = await reglasVivo(ad, ARRANQUE)
    expect(rs.filter((x) => x.estado === 'cumple').map((x) => x.id)).toEqual(['WEB-01'])
    expect(rs.find((x) => x.id === 'WEB-02')!.estado).toBe('sin-medir')
    expect(rs.find((x) => x.id === 'WEB-20')!.detalle).toMatch(/entrar como administrador/)
    expect(() => quiere(ad, 'crearFactura')).toThrow(NoSabe)
  })
  it('si la salida de stock falla por un error del adaptador (también la de control), queda sin medir', async () => {
    const { ad } = await armar('odoo')
    ad.acciones.sacarStock = async () => ({ hecho: false, estado: 200, detalle: "ValueError: Invalid field 'name'" })
    const [r] = await reglasVivo(ad, ARRANQUE, { solo: ['WEB-29'] })
    expect(r!.estado).toBe('sin-medir')
  })
  it('si ni el administrador puede la acción de administrador, WEB-07 queda sin medir', async () => {
    const { ad } = await armar('twenty')
    ad.acciones.accionDeAdmin = async () => ({ hecho: false, estado: 200, detalle: 'Field "roleId" was not provided' })
    const [r] = await reglasVivo(ad, ARRANQUE, { solo: ['WEB-07'] })
    expect(r!.estado).toBe('sin-medir')
  })
  it('si no encendió: WEB-01 falta y el resto sin medir', async () => {
    const { ad } = await armar('dolibarr')
    const rs = await reglasVivo(ad, { ...ARRANQUE, ok: false })
    expect(estados(rs)['WEB-01']).toBe('falta')
    expect(rs.filter((x) => x.estado === 'cumple')).toEqual([])
  })
})

describe('piezas', () => {
  it('numeración: serie y número, repetidos y saltos', () => {
    expect(partirNumero('FA2612-0007')).toEqual({ serie: 'FA2612-', n: 7 })
    expect(partirNumero('INV/2026/00012')).toEqual({ serie: 'INV/2026/', n: 12 })
    expect(revisarNumeros(['A-1', 'A-2', 'A-3'])).toEqual({ repetidos: [], saltos: [] })
    expect(revisarNumeros(['A-1', 'A-2', 'A-2', 'A-4'])).toEqual({ repetidos: ['A-2'], saltos: ['A-2→4'] })
    expect(revisarNumeros(['A-1', 'B-1', 'A-2'])).toEqual({ repetidos: [], saltos: [] })
  })
  it('juntar: una regla por número; gana «falta»; lo no medido en vivo deja lo del código', () => {
    const e = (id: string, estado: ReglaPerfil['estado'], detalle: string): ReglaPerfil => ({ id, regla: `r ${id}`, porque: 'p', estado, detalle, enlace: 'x' })
    const rs = juntar([e('WEB-05', 'cumple', 'código ok'), e('WEB-20', 'cumple', 'revisa el estado'), e('WEB-25', 'falta', 'float')], [e('WEB-05', 'sin-medir', 'no encendió'), e('WEB-20', 'falta', 'se borró la emitida'), e('WEB-06', 'cumple', 'sin sesión nada')])
    expect(rs.map((x) => `${x.id}:${x.estado}`)).toEqual(['WEB-05:cumple', 'WEB-06:cumple', 'WEB-20:falta', 'WEB-25:falta'])
    expect(rs.find((x) => x.id === 'WEB-20')!.detalle).toMatch(/se borró la emitida.*Leyendo el código: revisa el estado/)
    expect(rs.find((x) => x.id === 'WEB-05')!.detalle).toMatch(/código ok \(Con la app encendida: no encendió\)/)
  })
  it('reconoce los sistemas y sus módulos', () => {
    expect(sistemaDe('/x/mimodulo', ['core/modules/modMiModulo.class.php'])).toMatchObject({ sistema: 'dolibarr', modulo: { nombre: 'mimodulo' } })
    expect(sistemaDe('/x/ventas_extra', ['__manifest__.py', 'models/a.py'])).toMatchObject({ sistema: 'odoo', modulo: { nombre: 'ventas_extra' } })
    expect(sistemaDe('/x', ['src/backend/InvenTree/InvenTree/settings.py'])?.sistema).toBe('inventree')
    expect(sistemaDe('/x', ['htdocs/main.inc.php', 'htdocs/master.inc.php'])?.sistema).toBe('dolibarr')
    expect(sistemaDe('/x', ['erpnext/hooks.py'])?.sistema).toBe('erpnext')
    expect(sistemaDe('/x', ['package.json', 'src/index.ts'])).toBeNull()
  })
  it('Docker: solo nombres propios y sin imágenes sin versión fija', async () => {
    expect(() => new Instancia('Mi App')).toThrow()
    const m = new Instancia('prueba', { sinInternet: true })
    expect(m.nombre('db')).toBe('puzel-erp-prueba-db')
    await expect(m.imagen('postgres', 10)).rejects.toThrow(/versión fija/)
    await expect(m.imagen('postgres:latest', 10)).rejects.toThrow(/versión fija/)
    await expect(m.correr('app', 'x:1', ['-p', '80:80'])).rejects.toThrow(/no permitida/)
  })
  it('sin sistema conocido, la parte en vivo queda sin medir y no toca Docker', async () => {
    const r = await empresaEnVivo('/nada', [], { visto: null })
    expect(r.reglas.every((x) => x.estado === 'sin-medir')).toBe(true)
    expect(r.reglas[0]!.detalle).toMatch(/Todavía no sé encender/)
  })
})

describe('en «Revisar tu app»', () => {
  it('un módulo de Dolibarr: la sección de empresa suma las reglas en vivo «sin medir» si no se enciende', async () => {
    const d = mkdtempSync(join(tmpdir(), 'empresa-vivo-'))
    carpetas.push(d)
    const archivos: Record<string, string> = {
      'core/modules/modFacturitas.class.php': '<?php class modFacturitas extends DolibarrModules {}',
      'class/factura.class.php': '<?php function borrar($db, $id) { $db->query("DELETE FROM llx_facture WHERE rowid = ".((int) $id)); }',
    }
    for (const [k, v] of Object.entries(archivos)) {
      mkdirSync(dirname(join(d, k)), { recursive: true })
      writeFileSync(join(d, k), v)
    }
    const r = await revisarPerfil(d, { sinInternet: true, saltar: ['ficha', 'herramientas'] })
    const s = r.secciones.find((x) => x.id === 'empresa')!
    expect(s).toBeTruthy()
    const ids = s.reglas.map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ['WEB-01', 'WEB-06', 'WEB-08', 'WEB-29', 'WEB-43']) expect(s.reglas.find((x) => x.id === id)?.detalle).toMatch(/No encendí la app/)
    // lo que lee el código no se pisa
    expect(s.reglas.find((x) => x.id === 'WEB-25')?.detalle ?? '').not.toMatch(/No encendí/)
  })
})

it('una carpeta con «:» o «,» no se monta en Docker (se leería como otro destino u opciones)', async () => {
  const { sistemaDe } = await import('../src/perfiles/empresa/sistema')
  expect(sistemaDe('/casa/mi_modulo', ['__manifest__.py'])?.modulo).toEqual({ dir: '/casa/mi_modulo', nombre: 'mi_modulo' })
  expect(sistemaDe('/casa/x:/etc:rw/mi_modulo', ['__manifest__.py'])?.modulo).toBeUndefined()
  expect(sistemaDe('/casa/a,b', ['core/modules/modFactura.class.php'])).toBeNull()
})
