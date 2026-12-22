import { describe, expect, it } from 'vitest'
import { avisosCuenta, cifras, dinero, filas, franjaDe, latencia, planoMapa, textoCosto, textoRegion } from './infra-modelo'
import { EJEMPLO_FOTOS, EJEMPLO_RESERVAS, EJEMPLO_TIENDA } from './infra-ejemplos'
import { distanciaKm, idaYVuelta, lugarDePais, lugarDeRegion } from './infra-regiones'
import type { Arquitectura } from './infra-tipos'

const fila = (m: Arquitectura, id: string) => filas(m).find((f) => f.c.id === id)!

describe('costos', () => {
  it('formatea cifras y rangos', () => {
    expect(dinero(0)).toBe('US$0')
    expect(dinero(5, true)).toBe('≈ US$5')
    expect(dinero(20, true, 45)).toBe('US$20–45')
    expect(dinero(3.3)).toBe('US$3,3')
  })
  it('lo de la cuenta o de la persona no se estima', () => {
    expect(textoCosto({ mes: 12, estimado: false }, 'cuenta')).toMatchObject({ cifra: 'US$12', nota: 'según tu cuenta', deLaCuenta: true })
    expect(textoCosto({ mes: 0, estimado: false }, 'cuenta').cifra).toBe('—')
    expect(textoCosto({ mes: 3, estimado: false }, 'persona')).toMatchObject({ cifra: 'US$3', nota: 'lo que indicaste' })
    expect(textoCosto(undefined, undefined).cifra).toBe('—')
    expect(textoCosto({ mes: null as unknown as number, estimado: true, nota: 'en la consola' }, 'config')).toMatchObject({ cifra: '—', nota: 'en la consola' })
  })
})

describe('regiones', () => {
  it('entiende cómo escribe la región cada proveedor', () => {
    expect(lugarDeRegion('us-east-1')?.ciudad).toBe('Virginia')
    expect(lugarDeRegion('aws-us-east-1')?.ciudad).toBe('Virginia') // Neon
    expect(lugarDeRegion('us-east-1a')?.ciudad).toBe('Virginia') // zona de disponibilidad
    expect(lugarDeRegion('iad1')?.zona).toBe('na-este') // Vercel
    expect(lugarDeRegion('scl')?.zona).toBe('sudamerica') // Fly
    expect(lugarDeRegion('marte-1')).toBeNull()
    expect(textoRegion('global')).toBe('en todo el mundo')
    expect(textoRegion('sa-east-1')).toBe('Sudamérica · sa-east-1')
    expect(textoRegion('marte-1')).toBe('marte-1')
  })
  it('estima la ida y vuelta por distancia (fórmula explicada en pantalla)', () => {
    const km = distanciaKm(lugarDePais('CL')!, lugarDeRegion('us-east-1')!)
    expect(km).toBeGreaterThan(7800)
    expect(km).toBeLessThan(8300)
    expect(idaYVuelta(km)).toBeGreaterThan(115)
    expect(idaYVuelta(km)).toBeLessThan(135)
    expect(idaYVuelta(0)).toBe(5)
  })
})

describe('tabla: app sin nada declarado (plan recomendado)', () => {
  const m = EJEMPLO_TIENDA
  it('una fila por parte publicable, con origen recomendado', () => {
    expect(filas(m).map((f) => f.c.id)).toEqual(['cliente:navegador', 'servidor:api', 'datos:sqlite', 'terceros:resend'])
    expect(filas(m).every((f) => f.origen === 'recomendado')).toBe(true)
    expect(fila(m, 'servidor:api')).toMatchObject({ ahora: 'localhost:3000', ahoraLocal: true, origen: 'recomendado' })
    expect(fila(m, 'servidor:api').costo.cifra).toBe('US$5')
    expect(fila(m, 'datos:sqlite').ahora).toBe('archivo tienda.db')
    expect(fila(m, 'terceros:resend').ahora).toBe('falta conectar')
  })
  it('«Cambiar» lleva a publicar o a la conexión', () => {
    expect(fila(m, 'servidor:api').cambiar).toEqual({ to: '/mi/terminar', search: { pestana: 'internet' } })
    expect(fila(m, 'terceros:resend').cambiar).toEqual({ to: '/conexiones', search: { ver: 'correo-resend' } })
  })
  it('tres cifras con N y supuestos', () => {
    const [a, p, c] = cifras(m)
    expect(a).toMatchObject({ cifra: 'US$0', detalle: 'todo corre en tu computador' })
    expect(p).toMatchObject({ cifra: '≈ US$5', detalle: 'al mes, estimado' })
    expect(c!.cifra).toBe('US$20–45')
    expect(c!.detalle).toBe('al mes, con 5.000 personas')
    expect(c!.supuestos.join(' ')).toMatch(/50 mil visitas/)
  })
  it('mapa: personas, borde (Vercel global), servidor en EE. UU. Oeste, datos en EE. UU. Este; correo en ámbar', () => {
    const pl = planoMapa(m)
    expect(pl.franjas.map((f) => f.titulo)).toEqual(['Personas · todo el mundo', 'Borde · cerca de cada persona', 'Servidor · EE. UU. Oeste', 'Datos y servicios'])
    expect(pl.tarjetas.find((t) => t.id === 'cliente:navegador')!.franja).toBe('borde')
    const falta = pl.flechas.find((f) => f.a === 'terceros:resend')!
    expect(falta.estilo).toBe('falta')
    expect(pl.flechas.some((f) => f.de === 'servidor:api' && f.a === 'datos:sqlite' && f.etiqueta === 'SQL')).toBe(true)
    expect(avisosCuenta(m)).toEqual([])
  })
})

describe('app con despliegue declarado (Vercel + GitHub Actions)', () => {
  const m = EJEMPLO_RESERVAS
  it('origen «declarado en el repo» y cuenta leída con fecha', () => {
    expect(fila(m, 'servidor:web').origen).toBe('config')
    const av = avisosCuenta(m)
    expect(av.map((a) => `${a.f.proveedor}:${a.tipo}`)).toEqual(['vercel:leida', 'supabase:leer'])
  })
  it('publicación automática punteada desde GitHub Actions y webhook de Stripe de vuelta', () => {
    const pl = planoMapa(m)
    const ci = pl.flechas.filter((f) => f.estilo === 'publicacion')
    expect(ci.length).toBeGreaterThan(0)
    expect(ci.every((f) => f.de === 'ci')).toBe(true)
    expect(pl.flechas.some((f) => f.de === 'terceros:stripe' && f.a === 'servidor:web' && f.etiqueta === 'webhook')).toBe(true)
    expect(pl.flechas.find((f) => f.de === 'personas' && f.a === 'borde:middleware')!.etiqueta).toBe('abren la app')
    // el navegador le pide datos directo a Supabase: eso no es «abrir la app»
    expect(pl.flechas.find((f) => f.de === 'personas' && f.a === 'datos:postgres')!.etiqueta).toBe('API')
  })
  it('latencia para Chile: página por el borde, datos por Virginia', () => {
    const l = latencia(m, 'CL')
    expect(l.base.borde).toBe(true)
    expect(l.pagina).toBe(13)
    expect(l.datos).toBeGreaterThan(120)
    expect(l.datos).toBeLessThan(145)
    expect(latencia(m, 'XX')).toMatchObject({ pagina: null, datos: null })
  })
})

describe('nube configurada a mano (AWS sin IaC) y algo agregado por la persona', () => {
  const m = EJEMPLO_FOTOS
  it('avisa que puede haber servicios a mano en AWS y ofrece conectar', () => {
    expect(avisosCuenta(m).map((a) => `${a.f.proveedor}:${a.tipo}`)).toEqual(['aws:conectar'])
  })
  it('costo desconocido de RDS no se inventa; lo agregado a mano dice «lo que indicaste»', () => {
    expect(fila(m, 'aws:rds').costo.cifra).toBe('—')
    expect(fila(m, 'persona:cloudfront')).toMatchObject({ origen: 'persona' })
    expect(fila(m, 'persona:cloudfront').costo).toMatchObject({ cifra: 'US$3', nota: 'lo que indicaste' })
  })
  it('franjas por ubicación real: servidor en Santiago, datos en São Paulo', () => {
    const pl = planoMapa(m)
    expect(pl.franjas.map((f) => f.titulo)).toEqual(['Personas · todo el mundo', 'Borde · cerca de cada persona', 'Servidor · Sudamérica', 'Datos y servicios · Sudamérica'])
    expect(franjaDe(m.componentes.find((c) => c.id === 'persona:cloudfront')!, null)).toBe('borde')
    expect(pl.tarjetas.find((t) => t.id === 'personas')!.componentes).toEqual(['cliente:navegador', 'cliente:movil'])
    // la cola es asíncrona pero es un pedido de verdad (sólida), no publicación
    expect(pl.flechas.find((f) => f.de === 'aws:sqs')!.estilo).toBe('pedido')
  })
  it('latencia para Chile con servidor en Santiago y base en São Paulo', () => {
    const l = latencia(m, 'CL')
    expect(l.datos).toBeGreaterThan(40)
    expect(l.datos).toBeLessThan(65)
  })
})

describe('el mapa no monta tarjetas', () => {
  for (const m of [EJEMPLO_TIENDA, EJEMPLO_RESERVAS, EJEMPLO_FOTOS]) {
    it(m.app.id, () => {
      const ts = planoMapa(m).tarjetas
      for (const a of ts) {
        for (const b of ts) {
          if (a === b) continue
          const choca = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
          expect(choca, `${a.id} con ${b.id}`).toBe(false)
        }
      }
      const pl = planoMapa(m)
      for (const t of ts) {
        expect(t.x).toBeGreaterThanOrEqual(0)
        expect(t.x + t.w).toBeLessThanOrEqual(pl.w + 1)
        expect(t.y + t.h).toBeLessThanOrEqual(pl.h)
      }
    })
  }
})
