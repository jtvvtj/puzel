import { describe, expect, it } from 'vitest'
import { baseAtaque, PERFILES, perfilDe, type ContextoAtacante } from '../../src/ciber/perfiles'

const ctx: ContextoAtacante = {
  url: 'http://127.0.0.1:12345',
  puerto: 12345,
  curl: '--unix-socket /tmp/red/app.sock http://127.0.0.1:12345',
  cuenta: { email: 'ana.9f@prueba.cl', clave: 'Una-clave-larga-y-rara-71' },
  admin: { email: 'admin@prueba.cl' },
  cwd: '/tmp/agente-permisos-1',
  minutos: 30,
}

describe('los 8 atacantes', () => {
  it('son 8, con su foco y su resumen', () => {
    expect(PERFILES.map((p) => p.nombre)).toEqual(['Inyección', 'Cuentas', 'Permisos', 'Pagos', 'Caché', 'Copia masiva', 'Archivos y red', 'Secretos y cifrado'])
    expect(new Set(PERFILES.flatMap((p) => p.foco)).size).toBe(8)
    expect(PERFILES.every((p) => p.resumen.length > 10)).toBe(true)
    expect(perfilDe('pagos')!.nombre).toBe('Pagos')
    expect(perfilDe('noexiste')).toBeUndefined()
  })
  it('cada prompt tiene la copia, el puerto y el protocolo de archivos', () => {
    for (const p of PERFILES) {
      const t = p.prompt(ctx)
      expect(t).toContain('una copia de prueba')
      expect(t).toContain(ctx.url)
      expect(t).toContain('12345')
      expect(t).toContain('--unix-socket /tmp/red/app.sock')
      expect(t).toContain(`${ctx.cwd}/intentos.jsonl`)
      expect(t).toContain(`${ctx.cwd}/hallazgos.json`)
      expect(t).toContain(`${ctx.cwd}/fin.json`)
      expect(t).toContain('"cortado"')
      expect(t).toContain(ctx.cuenta!.email)
      expect(t).toContain(ctx.admin.email)
      expect(t).toContain(p.resumen)
    }
  })
  it('sin cuentas también se puede atacar', () => {
    const t = baseAtaque({ ...ctx, cuenta: null }, 'Inyección')
    expect(t).toContain('La app no tiene cuentas')
    expect(t).not.toContain(ctx.cuenta!.email)
  })
})
