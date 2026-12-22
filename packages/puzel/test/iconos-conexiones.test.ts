import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { base, iconosDelHtml, oficialDe, revisar, svgSeguro } from '../scripts/iconos-conexiones'
import { catalogoParaPantalla, ICONOS_DIR } from '../src/conexiones-rutas'
import { cargarConexiones } from '../src/conexiones'

const fuentes = JSON.parse(readFileSync(join(ICONOS_DIR, 'fuentes.json'), 'utf8')) as {
  iconos: Record<string, { sitio: string; icono: string; fecha: string; tono: string | null }>
  oficiales: Record<string, string>
  sin_icono: Record<string, string>
}

describe('íconos de la Tienda de conexiones', () => {
  it('lee los íconos que declara una página (sin mask-icon) y su manifest', () => {
    const html = `<head><link rel="icon" href="/f-32.png" sizes="32x32"><link rel='apple-touch-icon' href="https://cdn.x.com/a.png">
      <link rel="mask-icon" href="/m.svg"><link rel="manifest" href="/site.webmanifest"><link href="/i.svg" rel="icon" type="image/svg+xml"><link rel="stylesheet" href="/s.css"></head>`
    const c = iconosDelHtml(html, 'https://www.empresa.cl/inicio')
    expect(c).toEqual([
      { url: 'https://www.empresa.cl/f-32.png', lado: 32 },
      { url: 'https://cdn.x.com/a.png', lado: 180 },
      { url: 'https://www.empresa.cl/site.webmanifest', lado: 0, manifest: true },
      { url: 'https://www.empresa.cl/i.svg', lado: 512 },
    ])
  })

  it('reconoce el dominio de la empresa', () => {
    expect(base('developers.mercadopago.com.ar')).toBe('mercadopago.com.ar')
    expect(base('www.correios.com.br')).toBe('correios.com.br')
    expect(base('docs.stripe.com')).toBe('stripe.com')
    expect(base('pay.weixin.qq.com')).toBe('qq.com')
  })

  it('quita de los SVG lo que podría correr', () => {
    const s = svgSeguro(Buffer.from('<svg onload="x()"><script>alert(1)</script><image href="file:///etc/passwd"/><rect/></svg>')).toString()
    expect(s).not.toMatch(/script|onload|image|passwd/)
    expect(s).toContain('<rect/>')
  })

  it('descarta un ícono vacío y nota si es oscuro con fondo transparente', async () => {
    const vacio = await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer()
    expect((await revisar(vacio)).ok).toBe(false)
    const negro = await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: await sharp({ create: { width: 30, height: 30, channels: 4, background: { r: 10, g: 10, b: 10, alpha: 1 } } }).png().toBuffer(), top: 17, left: 17 }]).png().toBuffer()
    expect(await revisar(negro)).toEqual({ ok: true, tono: 'oscuro' })
    // letras oscuras con un detalle de color claro (como FedEx o Jumia): sigue siendo oscuro
    const mixto = await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([
        { input: await sharp({ create: { width: 40, height: 20, channels: 4, background: { r: 40, g: 20, b: 90, alpha: 1 } } }).png().toBuffer(), top: 22, left: 4 },
        { input: await sharp({ create: { width: 16, height: 20, channels: 4, background: { r: 255, g: 220, b: 120, alpha: 1 } } }).png().toBuffer(), top: 22, left: 44 },
      ]).png().toBuffer()
    expect((await revisar(mixto)).tono).toBe('oscuro')
  })

  it('toda conexión activa tiene logo oficial, ícono de su sitio o queda anotada para sus iniciales', () => {
    const activas = cargarConexiones().conexiones.filter((c) => c.estado === 'activo')
    const faltan = activas.filter((c) => !oficialDe(c.nombre) && !existsSync(join(ICONOS_DIR, `${c.id}.png`)) && !fuentes.sin_icono[c.id])
    expect(faltan.map((c) => c.id)).toEqual([])
    // casi todas con imagen real
    expect(activas.filter((c) => fuentes.sin_icono[c.id]).length).toBeLessThan(activas.length * 0.2)
  })

  it('cada ícono es un PNG de 64×64 con su origen anotado, y entre todos pesan menos de 3 MB', async () => {
    const pngs = readdirSync(ICONOS_DIR).filter((f) => f.endsWith('.png'))
    expect(pngs.length).toBeGreaterThan(200)
    let peso = 0
    for (const f of pngs) {
      const id = f.replace(/\.png$/, '')
      const x = fuentes.iconos[id]
      expect(x, id).toBeTruthy()
      expect(x?.icono).toMatch(/^https:\/\//)
      expect(x?.sitio).toMatch(/^https:\/\//)
      expect(x?.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      const m = await sharp(join(ICONOS_DIR, f)).metadata()
      expect([m.format, m.width, m.height], id).toEqual(['png', 64, 64])
      peso += statSync(join(ICONOS_DIR, f)).size
    }
    expect(peso).toBeLessThan(3 * 1024 * 1024)
    expect(readdirSync(ICONOS_DIR).filter((f) => f.endsWith('.svg'))).toEqual([])
  })

  it('GET /conexiones dice qué ícono le toca a cada una', () => {
    const p = catalogoParaPantalla()
    for (const c of p.conexiones) {
      if (existsSync(join(ICONOS_DIR, `${c.id}.png`)) && fuentes.iconos[c.id]) expect(c.icono, c.id).toBe(`${c.id}.png`)
      else expect(c.icono, c.id).toBeNull()
      expect([null, 'oscuro', 'claro']).toContain(c.icono_tono)
    }
  })
})
