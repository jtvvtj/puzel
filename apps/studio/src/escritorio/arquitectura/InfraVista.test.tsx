import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { EJEMPLO_FOTOS, EJEMPLO_RESERVAS, EJEMPLO_TIENDA } from './infra-ejemplos'
import { InfraVista } from './InfraVista'

// sin router: «Cambiar» y «Conectar» son enlaces comunes con su destino a la vista
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, search, children, ...p }: { to: string; search?: Record<string, string>; children: React.ReactNode }) => <a href={`${to}${search ? `?${new URLSearchParams(search)}` : ''}`} {...p}>{children}</a>,
  useNavigate: () => () => {},
}))

const html = (m: typeof EJEMPLO_TIENDA, forma: 'tabla' | 'mapa') => renderToStaticMarkup(<InfraVista app={{ id: m.app.id }} modelo={m} forma={forma} />)

describe('InfraVista', () => {
  it('tabla de una app sin despliegue declarado: plan recomendado, tres cifras y «Cambiar»', () => {
    const h = html(EJEMPLO_TIENDA, 'tabla')
    expect(h).toContain('Tu repo no dice cómo publicarla')
    expect(h).toContain('Con mucha gente')
    expect(h).toContain('al mes, con 5.000 personas')
    expect(h).toContain('recomendado por Puzel')
    expect(h).toContain('href="/mi/terminar?pestana=internet"')
    expect(h).toContain('href="/conexiones?ver=correo-resend"')
    expect(h).toContain('role="tab" aria-selected="true"')
    // logo oficial del proveedor
    expect(h).toContain('data-logo="railway"')
  })
  it('despliegue declarado: archivos del repo, cuenta leída con fecha y «Volver a leer mi cuenta»', () => {
    const h = html(EJEMPLO_RESERVAS, 'tabla')
    expect(h).toContain('Así la publica tu repo:')
    expect(h).toContain('vercel.json')
    expect(h).toContain('.github/workflows/ci.yml')
    expect(h).toContain('Leído de tu cuenta de Vercel')
    expect(h).toContain('Volver a leer mi cuenta')
    expect(h).toContain('declarado en el repo')
  })
  it('señales de AWS sin detalle: aviso con «Conectar mi cuenta para verlos» y «Agregar algo que configuré a mano»', () => {
    const h = html(EJEMPLO_FOTOS, 'tabla')
    expect(h).toContain('Puede haber servicios configurados a mano en AWS')
    expect(h).toContain('Conectar mi cuenta para verlos')
    expect(h).toContain('Agregar algo que configuré a mano')
    expect(h).toContain('lo agregaste tú')
    expect(h).toContain('lo que indicaste')
  })
  it('mapa global: franjas, tarjetas, flechas con su interacción, leyenda y latencia', () => {
    const h = html(EJEMPLO_RESERVAS, 'mapa')
    expect(h).toContain('Personas · todo el mundo')
    expect(h).toContain('Borde · cerca de cada persona')
    expect(h).toContain('Servidor · EE. UU. Este')
    expect(h).toContain('data-estilo="publicacion"')
    expect(h).toContain('data-tarjeta="ci"')
    expect(h).toContain('Publicación automática')
    expect(h).toContain('Una persona en')
    expect(h).toMatch(/página ≈ \d+ ms/)
    const f = html(EJEMPLO_TIENDA, 'mapa')
    expect(f).toContain('data-estilo="falta"')
    expect(f).toContain('Falta conectar')
  })
})
