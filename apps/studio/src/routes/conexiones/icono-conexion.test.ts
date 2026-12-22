import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { logoDe } from '@/components/LogoDe'
import { COLOR_MONOGRAMA, iconoServicio, iniciales } from './IconoConexion'

const raiz = join(__dirname, '../../../../..')
const ymls = [join(raiz, 'data/conexiones/conexiones.yml'), ...readdirSync(join(raiz, 'data/conexiones/regiones')).filter((f) => f.endsWith('.yml')).map((f) => join(raiz, 'data/conexiones/regiones', f))]
/** id, nombre, categoría y estado de cada conexión, leídos del YAML (cada una empieza con «- id:»). */
const conexiones = ymls.flatMap((f) => readFileSync(f, 'utf8').split(/\n\s*- id: /).slice(1).map((b) => ({
  id: b.split('\n')[0]?.trim() ?? '',
  nombre: (/\n\s+nombre: (.+)/.exec(b)?.[1] ?? '').trim().replace(/^["']|["']$/g, ''),
  categoria: (/\n\s+categoria: (\S+)/.exec(b)?.[1] ?? '').trim(),
  activa: !/\n\s+estado: retirado/.test(b),
})))

/** Los servicios de «Conectar» como los arma el motor (Taller.servicios): los de data/infra/mcp.yml, sin lo que va entre paréntesis. */
const mcp = readFileSync(join(raiz, 'data/infra/mcp.yml'), 'utf8').split(/^mcp:\n/m)[1]?.split(/^\S/m)[0] ?? ''
const servicios = [...mcp.matchAll(/^ {2}([a-z0-9-]+):\n {4}nombre: (.+)$/gm)].map((m) => ({ id: m[1]!, nombre: m[2]!.trim().replace(/\s*\(.*\)$/, '') }))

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
  it('ningún servicio de «Conectar» se queda sin logo ni ícono de su sitio', () => {
    // todos los del archivo, para que un cambio de forma no deje la prueba mirando menos
    expect(servicios.length).toBe([...mcp.matchAll(/^ {2}[a-z0-9-]+:/gm)].length)
    expect(servicios.map((s) => s.id)).toEqual(expect.arrayContaining(['vercel', 'cloudflare', 'heroku', 'fly', 'aws', 'mongodb', 'firebase', 'google-cloud', 'azure', 'n8n']))
    const { iconos } = JSON.parse(readFileSync(join(raiz, 'data/conexiones/iconos/fuentes.json'), 'utf8')) as { iconos: Record<string, { tono: string | null }> }
    // si la empresa pidió quitarlo, en sitios.yml queda el motivo en vez de su sitio (docs/permisos-logos.md): va con iniciales
    const sitios = readFileSync(join(raiz, 'data/conexiones/iconos/sitios.yml'), 'utf8')
    const quitado = (id: string) => new RegExp(`^${id}: "`, 'm').test(sitios)
    const porSitio = servicios.filter((s) => !logoDe(s.nombre) && !quitado(s.id))
    expect(porSitio.filter((s) => !iconos[s.id] || !existsSync(join(raiz, 'data/conexiones/iconos', iconoServicio(s).icono ?? ''))).map((s) => s.id)).toEqual([])
    // y se ven en los dos temas: el tono que pide cada uno es el que usa la pantalla
    expect(porSitio.filter((s) => (iconos[s.id]?.tono ?? null) !== (iconoServicio(s).icono_tono ?? null)).map((s) => s.id)).toEqual([])
  })
})
