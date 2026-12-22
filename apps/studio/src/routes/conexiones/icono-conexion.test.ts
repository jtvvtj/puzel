import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { logoDe } from '@/components/LogoDe'
import { COLOR_MONOGRAMA, iniciales } from './IconoConexion'

const raiz = join(__dirname, '../../../../..')
const ymls = [join(raiz, 'data/conexiones/conexiones.yml'), ...readdirSync(join(raiz, 'data/conexiones/regiones')).filter((f) => f.endsWith('.yml')).map((f) => join(raiz, 'data/conexiones/regiones', f))]
/** id, nombre, categoría y estado de cada conexión, leídos del YAML (cada una empieza con «- id:»). */
const conexiones = ymls.flatMap((f) => readFileSync(f, 'utf8').split(/\n\s*- id: /).slice(1).map((b) => ({
  id: b.split('\n')[0]?.trim() ?? '',
  nombre: (/\n\s+nombre: (.+)/.exec(b)?.[1] ?? '').trim().replace(/^["']|["']$/g, ''),
  categoria: (/\n\s+categoria: (\S+)/.exec(b)?.[1] ?? '').trim(),
  activa: !/\n\s+estado: retirado/.test(b),
})))

describe('ícono de cada conexión', () => {
  it('saca iniciales legibles', () => {
    expect(iniciales('Mercado Pago')).toBe('MP')
    expect(iniciales('Flow')).toBe('F')
    expect(iniciales('99minutos')).toBe('99')
    expect(iniciales('Pago en OXXO (vía pasarela)')).toBe('PO')
    expect(iniciales('DIAN – Factura electrónica')).toBe('D')
    expect(iniciales('Baiwang (百望云) — factura')).toBe('B')
    expect(iniciales('微信支付')).toBe('微')
  })

  it('ninguna conexión activa se queda sin logo, ícono de su sitio ni iniciales', () => {
    const activas = conexiones.filter((c) => c.activa)
    expect(activas.length).toBeGreaterThan(300)
    const sin = activas.filter((c) => !logoDe(c.nombre) && !existsSync(join(raiz, 'data/conexiones/iconos', `${c.id}.png`)) && !(iniciales(c.nombre) && COLOR_MONOGRAMA[c.categoria]))
    expect(sin.map((c) => c.id)).toEqual([])
  })
})
