/**
 * Pedidos reales del benchmark (etapa 3): lo que el plan proponía y los agentes descartaban siempre. Usa el índice
 * real de piezas y de apps, como el agente.
 */
import { describe, expect, it } from 'vitest'
import { Puzel } from '../src/index'
import { baseQuery } from '../src/base'
import { plan, receivesData, slotsFor } from '../src/plan'

// el texto común de los pedidos de apps nuevas («contenido de ejemplo realista» colaba un blog)
const WEB_NEW = 'Crea la app en esta carpeta (está vacía) con Vite + React + TypeScript + Tailwind CSS v4, usando npm. Usa React Router para las rutas. Tiene que compilar con `npm run build` y funcionar con `npm run preview` (también al entrar directo a cada ruta). Textos en español y contenido de ejemplo realista. No hace falta backend: usa datos de ejemplo en el código.'
const ADMIN = `${WEB_NEW}\n\nPanel de administración de usuarios.\n- En "/usuarios" una tabla (nombre, email, rol, estado, fecha de alta) con 25 usuarios de ejemplo, búsqueda por nombre o email, filtro por rol, orden por columna y paginación de 10 por página.\n- Botón "Nuevo usuario" que abre un modal con un formulario validado (nombre obligatorio, email válido, rol). Al guardar, el usuario aparece en la tabla.`
const TIENDA = `${WEB_NEW}\n\nTienda online de café: catálogo de productos con filtros, detalle de producto y carrito con checkout.`
const AUTH = 'Agrega "/login" y "/registro". Login: email, contraseña, "recordarme", enlace "¿Olvidaste tu contraseña?" y botones para entrar con Google y GitHub. Registro: nombre, email, contraseña y confirmación, con indicador de seguridad de la contraseña. Ambos con validación en el cliente y mensajes de error bajo cada campo.'
const EXPO = 'Crea en esta carpeta (está vacía) una app móvil con Expo (React Native + TypeScript), usando npm.\n\nApp «Rutina», para registrar hábitos.\n- Navegación con pestañas inferiores: Inicio, Hábitos y Perfil.\n- Perfil: avatar, nombre, estadísticas (hábitos activos, mejor racha) y ajustes (notificaciones on/off).'
const GRAFICOS = 'Agrega "/dashboard" (con enlace en la barra de navegación): 4 tarjetas de métricas de pedidos con variación porcentual, un gráfico de líneas de ventas de los últimos 12 meses y un gráfico de barras de pedidos por categoría.'

const pz = new Puzel()
const ids = (req: string) => slotsFor(req).map((s) => s.slot.id)

describe('ranuras de los pedidos del benchmark', () => {
  it('«contenido de ejemplo» no es un blog', () => {
    for (const req of [ADMIN, TIENDA]) expect(ids(req)).not.toEqual(expect.arrayContaining(['post-list']))
    for (const req of [ADMIN, TIENDA]) expect(ids(req)).not.toContain('article')
    expect(ids('un blog con artículos y newsletter')).toContain('post-list')
  })
  it('admin de usuarios: la tabla, sin barra lateral ni métricas que nadie pidió', () => {
    const x = ids(ADMIN)
    expect(x).toContain('table')
    expect(x).not.toContain('sidebar')
    expect(x).not.toContain('kpis')
    // nombradas, entran igual
    expect(ids(GRAFICOS)).toEqual(expect.arrayContaining(['kpis', 'chart']))
    expect(ids('un panel con barra lateral y una tabla de clientes')).toContain('sidebar')
  })
  it('«mensajes de error» no es un chat', () => {
    expect(ids(AUTH)).not.toContain('chat')
    expect(ids('una app de chat con mensajes directos')).toContain('chat')
  })
  it('expo: sin «pantalla móvil» genérica y solo piezas nativas', () => {
    expect(ids(EXPO)).not.toContain('mobile-screen')
    const p = plan(EXPO, pz['finder'], null)
    const picks = p.slots.flatMap((s) => (s.pick ? [s.pick.piece] : []))
    expect(picks.length).toBeGreaterThan(0)
    for (const piece of picks) expect(piece.runtime).toBe('react-native')
  })
})

describe('piezas del plan', () => {
  it('la tabla del admin recibe las filas por props (antes: «sin pieza»)', () => {
    const t = plan(ADMIN, pz['finder'], null).slots.find((s) => s.slot.id === 'table')!
    expect(t.pick).not.toBeNull()
    expect(receivesData(t.pick!.piece)).toBe(true)
  })
  it('login y registro: no se propone uno de contenido fijo si hay otro que lo reciba', () => {
    const p = plan(AUTH, pz['finder'], null)
    for (const id of ['login', 'signup']) {
      const s = p.slots.find((x) => x.slot.id === id)
      if (s?.pick) expect(s.pick.piece.fixed).toBeFalsy()
    }
  })
})

describe('base', () => {
  it('pedido en español: sin palabras de relleno y con los términos del catálogo (en inglés)', () => {
    const q = baseQuery('app web para guardar enlaces (título, URL y etiquetas) con búsqueda').split(' ')
    expect(q).toEqual(expect.arrayContaining(['bookmark', 'link', 'search', 'tag']))
    for (const w of ['app', 'web', 'para', 'con', 'y']) expect(q).not.toContain(w)
  })
  it('«guardar enlaces con etiquetas» trae gestores de marcadores', () => {
    const hits = pz['appFinder']()!.find('app web para guardar enlaces (título, URL y etiquetas) con búsqueda', null, 3)
    const text = hits.map((h) => `${h.app.r} ${h.app.d}`.toLowerCase())
    expect(text.filter((t) => /bookmark|link/.test(t)).length).toBeGreaterThanOrEqual(2)
  })
})

describe('instrucciones del agente', () => {
  it('partir de un proyecto existente: base, clonar dentro de la carpeta y sin plan con add', async () => {
    const { AGENT_INSTRUCTIONS } = await import('../src/agent')
    expect(AGENT_INSTRUCTIONS).toMatch(/Trabaja solo dentro de la carpeta del proyecto/)
    expect(AGENT_INSTRUCTIONS).toMatch(/partir de un proyecto que ya existe[^\n]*puzel_base[^\n]*dentro de la carpeta[^\n]*No llames puzel_plan con add/)
  })
})
