import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { adaptadorDe, agregarAdaptador, clavesQueFaltan, conexionesAgregadas, formaDe, Manifiesto } from '../src/adaptadores'

const raiz = mkdtempSync(join(tmpdir(), 'puzel-formas-'))
afterAll(() => rmSync(raiz, { recursive: true, force: true }))
const clave = (nombre: string, obligatoria = false) => ({ nombre, obligatoria, secreta: false, explica: 'adaptador.x.clave.y' })
const base = { id: 'x', modulo: 'modulo.ts', archivo: 'x.ts', uso: 'adaptador.x.uso' }

describe('«una de estas formas» (grupos) en adaptador.json', () => {
  it('basta con completar una forma; si ninguna está, pide lo que falta de la más avanzada', () => {
    const m = { claves: [clave('KA', true), clave('KB'), clave('KC'), clave('KD')], grupos: [['KB', 'KC'], ['KD']] }
    const con = (...xs: string[]) => (n: string) => xs.includes(n)
    expect(clavesQueFaltan(m, con('KA', 'KD'))).toEqual([])
    expect(clavesQueFaltan(m, con('KA', 'KB', 'KC'))).toEqual([])
    expect(clavesQueFaltan(m, con('KD'))).toEqual(['KA'])
    expect(clavesQueFaltan(m, con('KA'))).toEqual(['KB', 'KC'])
    expect(clavesQueFaltan(m, con('KA', 'KC'))).toEqual(['KB'])
    expect(clavesQueFaltan({ claves: [clave('KA', true), clave('KB')] }, con())).toEqual(['KA'])
    expect([formaDe(m, 'KC'), formaDe(m, 'KD'), formaDe(m, 'KA')]).toEqual([1, 2, null])
  })
  it('el formato revisa los grupos: claves que existen, no obligatorias, sin repetir y al menos dos formas', () => {
    const ok = { ...base, claves: [clave('KA'), clave('KB')], grupos: [['KA'], ['KB']] }
    expect(Manifiesto.safeParse(ok).success).toBe(true)
    expect(Manifiesto.safeParse({ ...ok, grupos: [['KA'], ['KZ']] }).success).toBe(false)
    expect(Manifiesto.safeParse({ ...ok, claves: [clave('KA', true), clave('KB')] }).success).toBe(false)
    expect(Manifiesto.safeParse({ ...ok, grupos: [['KA', 'KB'], ['KB']] }).success).toBe(false)
    expect(Manifiesto.safeParse({ ...ok, grupos: [['KA']] }).success).toBe(false)
  })
  it('Gmail: con cuenta de servicio completa, «Terminar» ya no pide las claves OAuth (y al revés)', () => {
    const g = adaptadorDe('gmail')!
    expect(g.grupos).toEqual([['GMAIL_CLIENTE_ID', 'GMAIL_CLIENTE_SECRETO', 'GMAIL_TOKEN_REFRESCO'], ['GMAIL_CUENTA_SERVICIO_CORREO', 'GMAIL_CUENTA_SERVICIO_LLAVE']])
    const d = mkdtempSync(join(raiz, 'app-'))
    mkdirSync(join(d, 'servidor'))
    writeFileSync(join(d, '.env.ejemplo'), '')
    const r = agregarAdaptador(d, 'gmail', 'Gmail')
    expect(r.claves.find((c) => c.nombre === 'GMAIL_CUENTA_SERVICIO_LLAVE')?.forma).toBe(2)
    const ej = readFileSync(join(d, '.env.ejemplo'), 'utf8')
    expect(ej).toMatch(/de 2 formas/)
    expect(ej).toMatch(/\(Forma 1 de 2\.\)\nGMAIL_CLIENTE_ID=/)
    expect(conexionesAgregadas(d)).toEqual([{ id: 'gmail', faltan: ['GMAIL_REMITENTE', 'GMAIL_CLIENTE_ID', 'GMAIL_CLIENTE_SECRETO', 'GMAIL_TOKEN_REFRESCO'] }])
    writeFileSync(join(d, '.env'), 'GMAIL_REMITENTE=ventas@x.cl\nGMAIL_CUENTA_SERVICIO_CORREO=puzel@p.iam.gserviceaccount.com\nGMAIL_CUENTA_SERVICIO_LLAVE="-----BEGIN ' + 'PRIVATE KEY-----\\nx"\n')
    expect(conexionesAgregadas(d)).toEqual([{ id: 'gmail', faltan: [] }])
    writeFileSync(join(d, '.env'), 'GMAIL_REMITENTE=ventas@x.cl\nGMAIL_CLIENTE_ID=1.apps.googleusercontent.com\nGMAIL_CLIENTE_SECRETO=s\nGMAIL_TOKEN_REFRESCO=r\n')
    expect(conexionesAgregadas(d)).toEqual([{ id: 'gmail', faltan: [] }])
    writeFileSync(join(d, '.env'), 'GMAIL_REMITENTE=ventas@x.cl\nGMAIL_CUENTA_SERVICIO_CORREO=puzel@p.iam.gserviceaccount.com\n')
    expect(conexionesAgregadas(d)).toEqual([{ id: 'gmail', faltan: ['GMAIL_CUENTA_SERVICIO_LLAVE'] }])
  })
})
