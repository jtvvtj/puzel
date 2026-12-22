import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { diagnosticar, distancia, enSimple, nombreDePagina, erroresDe, paquetesQueFaltan, perfecta, presupuestar, soloRasgos, type Arreglo, type Rasgos } from '../src/diagnostico'
import { anotarMedida, arreglos, esperado, medidas } from '../src/gasto'

const r = (x: Partial<Rasgos> = {}): Rasgos => ({ paginas: 5, noSeVen: 0, paquetes: 0, errores: 0, arma: 1, servidor: 0, textos: 0, lineas: 2000, ...x })
const base = { paginas: 5, lineas: 2000, textos: 40, traducir: false, porConectar: 0 }

describe('diagnóstico de una copia', () => {
  it('saca los paquetes que faltan de las notas y del armado, sin repetir', () => {
    const notas = ['Las páginas usan el paquete «zod», que la original no declaraba.', 'El paquete «@acme/ui» venía de una dirección propia (git+x): reemplázalo.', '@prisma/client es del servidor: quedó vacío en src/db.ts; conéctalo.', 'Otra nota sin paquete.']
    const salida = 'error during build:\n[vite]: Rollup failed to resolve import "framer-motion/dist" from "src/a.tsx".\nCould not resolve "zod"'
    expect(paquetesQueFaltan(notas, salida).sort()).toEqual(['@acme/ui', '@prisma/client', 'framer-motion', 'zod'])
  })
  it('cuenta los errores de tipos; si no armó y no hay de tipos, al menos uno', () => {
    expect(erroresDe('src/a.ts(1,2): error TS2304: x\nsrc/b.ts(3,4): error TS2322: y\nok', true).n).toBe(2)
    expect(erroresDe('todo bien', true).n).toBe(0)
    expect(erroresDe('algo raro pasó', false).n).toBe(1)
    expect(erroresDe('Error: x\nfailed to load\n  at y', false).n).toBe(2)
  })
  it('junta páginas, paquetes, errores y partes de servidor', () => {
    const d = diagnosticar({
      inv: { paginas: ['/', '/precios', '/blog', '/contacto'], huecos: ['src/api.ts', 'src/db.ts'], notas: ['Las páginas usan el paquete «zod», que la original no declaraba.'] },
      base: { ...base, traducir: true },
      salida: 'src/a.ts(1,2): error TS2304: no existe',
      compila: false,
      arma: true,
      fotos: { malas: 1, dice: '/blog: queda en blanco' },
    })
    expect(soloRasgos(d)).toEqual({ paginas: 4, noSeVen: 1, paquetes: 1, errores: 1, arma: 1, servidor: 2, textos: 40, lineas: 2000 })
    expect(d.cuales).toEqual(['/blog'])
    const otra = diagnosticar({ inv: null, base, salida: '', compila: true, arma: true, fotos: { malas: 1, dice: '/, /a en el celular: queda en blanco · / en el computador: no carga' } })
    expect(otra.cuales).toEqual(['/', '/a'])
    expect(enSimple(diagnosticar({ inv: { paginas: ['/'], huecos: [], notas: [] }, base, salida: '', compila: true, arma: true, fotos: { malas: 1, dice: '/: queda en blanco' } }))[0]).toBe('Su página todavía no se ve (sale en blanco o no carga).')
    const t = enSimple(d).join(' ')
    expect(t).toContain('Se ven 3 de sus 4 páginas. No se ve la página «blog»: sale en blanco o no carga.')
    expect(t).toContain('Le falta 1 pieza que usa y no venía incluida (zod). La IA la agrega.')
    expect(t).toContain('aparece 1 error en su código. La IA lo corrige.')
    expect(t).toContain('2 partes necesitan un servidor que guarde cosas')
    expect(t).toContain('40 textos por pasar al español')
    expect(t).not.toMatch(/TS\d|paquete|build|npm/)
  })
  it('nombra las páginas en simple: la portada, «precios», y si son muchas, «y N más»', () => {
    expect(nombreDePagina('/')).toBe('la portada (la página de inicio)')
    expect(nombreDePagina('/precios')).toBe('la página «precios»')
    expect(nombreDePagina('/mi-cuenta/ajustes')).toBe('la página «mi cuenta › ajustes»')
    expect(nombreDePagina('/blog/[slug]')).toBe('la página de cada «blog»')
    expect(nombreDePagina('/:id')).toBe('la página de cada elemento')
    const una = diagnosticar({ inv: { paginas: ['/', '/a', '/b', '/c', '/d', '/e', '/f', '/g', '/h'], huecos: Array(26).fill('x.ts'), notas: [] }, base, salida: 'src/a.ts(1,2): error TS1: x\n'.repeat(7), compila: false, arma: true, fotos: { malas: 1, dice: '/: queda en blanco' } })
    // los paquetes que faltan los dice el armado
    const t = enSimple({ ...una, paquetes: 1, faltan: ['drizzle-orm'] })
    expect(t).toEqual([
      'Se ven 8 de sus 9 páginas. No se ve la portada (la página de inicio): sale en blanco o no carga.',
      'Le falta 1 pieza que usa y no venía incluida (drizzle-orm). La IA la agrega.',
      'Al prepararla para abrirla aparecen 7 errores en su código. La IA los corrige.',
      '26 partes necesitan un servidor que guarde cosas (datos, cuentas, pedidos); en la copia todavía no funcionan. La IA las conecta.',
    ])
    const muchas = enSimple({ ...una, noSeVen: 6, cuales: ['/', '/precios', '/blog', '/contacto'], paquetes: 5, faltan: ['a', 'b', 'c', 'd'] }).join(' ')
    expect(muchas).toContain('Se ven 3 de sus 9 páginas. No se ven la portada (la página de inicio), la página «precios», la página «blog» y 3 más: salen en blanco o no cargan.')
    expect(muchas).toContain('Le faltan 5 piezas que usa y no venían incluidas (a, b, c y 2 más). La IA las agrega.')
    expect(muchas).not.toMatch(/: \/\.|No se ven: /)
  })
  it('si ni Vite la arma, no se ve ninguna página', () => {
    const d = diagnosticar({ inv: null, base, salida: 'error during build', compila: false, arma: false, fotos: null })
    expect(d.noSeVen).toBe(5)
    expect(d.arma).toBe(0)
    expect(enSimple(d)[0]).toMatch(/Todavía no se puede abrir/)
  })
  it('una copia perfecta se dice en una frase', () => {
    const d = diagnosticar({ inv: { paginas: ['/', '/a'], huecos: [], notas: [] }, base, salida: '', compila: true, arma: true, fotos: { malas: 0, dice: '' } })
    expect(perfecta(d)).toBe(true)
    expect(enSimple(d)).toEqual(['Se ven sus 2 páginas y no le falta nada.'])
  })
  it('si armó pero no se pudieron sacar fotos, no dice que está perfecta', () => {
    const d = diagnosticar({ inv: { paginas: ['/'], huecos: [], notas: [] }, base, salida: '', compila: true, arma: true, fotos: null })
    expect(perfecta(d)).toBe(false)
    expect(enSimple(d)[0]).toMatch(/no pude mirar sus páginas/)
    expect(presupuestar(d, 'opencode-go/hy4-flash', [])).toMatchObject({ que: 'sin-datos' })
  })
})

describe('presupuesto', () => {
  const hechos: Arreglo[] = [
    { modelo: 'opencode-go/hy4-flash', costo: 0.05, minutos: 10, rasgos: r({ servidor: 3, errores: 4 }) },
    { modelo: 'opencode-go/hy4-flash', costo: 0.07, minutos: 14, rasgos: r({ servidor: 4, errores: 5 }) },
    { modelo: 'opencode-go/hy4-flash', costo: 0.06, minutos: 12, rasgos: r({ servidor: 3, errores: 6 }) },
    // muy distinta: no arma, muchas páginas en blanco y paquetes faltantes
    { modelo: 'opencode-go/hy4-flash', costo: 0.9, minutos: 60, rasgos: r({ arma: 0, noSeVen: 30, paginas: 30, paquetes: 12, errores: 80, servidor: 40 }) },
  ]
  it('una app perfecta: lista, sin costo', () => {
    expect(presupuestar(r(), 'opencode-go/hy4-flash', hechos)).toMatchObject({ que: 'lista' })
  })
  it('usa las de fallas parecidas, no la muy distinta', () => {
    const p = presupuestar(r({ servidor: 3, errores: 5 }), 'opencode-go/hy4-flash', hechos)
    if (p.que !== 'estimado') throw new Error(p.dice)
    expect(p.parecidas).toBe(3)
    expect(p.mismaIA).toBe(true)
    expect(p.costo[0]).toBeCloseTo(0.0425, 2)
    expect(p.costo[1]).toBeCloseTo(0.0805, 2)
    expect(p.minutos).toEqual([9, 16])
    expect(p.dice).toMatch(/Costaría entre 4 centavos y 8 centavos\. Tardaría entre 9 y 16 minutos/)
  })
  it('la distancia crece con las fallas que más trabajo dan', () => {
    expect(distancia(r(), r())).toBe(0)
    expect(distancia(r(), r({ arma: 0 }))).toBeGreaterThan(distancia(r(), r({ paginas: 6 })))
  })
  it('sin parecidas lo dice honestamente', () => {
    const p = presupuestar(r({ textos: 900, paquetes: 3 }), 'opencode-go/hy4-flash', [])
    expect(p).toMatchObject({ que: 'sin-datos' })
    expect(p.dice).toMatch(/primera vez con una app así/)
  })
  it('si no hay con el mismo modelo, usa las de otra IA y lo avisa', () => {
    const p = presupuestar(r({ servidor: 3, errores: 5 }), 'opencode-go/muse-ember-1.1', hechos)
    expect(p).toMatchObject({ que: 'estimado', mismaIA: false })
    expect(p.dice).toMatch(/con otra IA/)
  })
  it('con un modelo gratis no cuesta, pero sí tarda', () => {
    const p = presupuestar(r({ servidor: 3, errores: 5 }), 'opencode/hy4-flash-free', hechos)
    if (p.que !== 'estimado') throw new Error(p.dice)
    expect(p.costo).toEqual([0, 0])
    expect(p.dice).toMatch(/No cuesta/)
  })
})

describe('lo que se anota al terminar', () => {
  let raiz = ''
  afterEach(() => rmSync(raiz, { recursive: true, force: true }))
  it('guarda costo, minutos y diagnóstico, y con eso calcula lo esperado', () => {
    raiz = mkdtempSync(join(tmpdir(), 'puzel-diag-'))
    const x = { tipo: 'otra', base: true, modelo: 'opencode-go/hy4-flash', paginas: 5 }
    for (const [c, m] of [[0.04, 8], [0.05, 10], [0.2, 11]] as const) anotarMedida(raiz, { ...x, costo: c, minutos: m, rasgos: r({ servidor: 3 }) })
    // gratis: sin costo pero con minutos y diagnóstico, se guarda igual; sin nada, no
    anotarMedida(raiz, { ...x, modelo: 'opencode/hy4-flash-free', costo: 0, minutos: 9, rasgos: r({ servidor: 3 }) })
    anotarMedida(raiz, { ...x, costo: 0 })
    expect(medidas(raiz)).toHaveLength(4)
    expect(arreglos(raiz).slice(0, 4).map((a) => a.minutos)).toEqual([8, 10, 11, 9])
    // lo esperado no cuenta la gratis (costo 0) y toma la mediana de las parecidas
    expect(esperado(raiz, { ...x, rasgos: r({ servidor: 3 }) })).toBe(0.05)
    // una app muy distinta no tiene parecidas con diagnóstico: vuelve a la cuenta por tamaño
    expect(esperado(raiz, { ...x, rasgos: r({ arma: 0, noSeVen: 30, paquetes: 20, errores: 90, servidor: 50 }) })).toBe(0.05)
    expect(esperado(raiz, { ...x, paginas: 200 })).toBeNull()
  })
})

describe('el taller muestra el diagnóstico y el presupuesto de la copia', () => {
  it('con la pausa de la copia, en simple y con cada modelo', async () => {
    const { Taller } = await import('../src/taller')
    const raiz = mkdtempSync(join(tmpdir(), 'puzel-diag-t-'))
    const t = new Taller(raiz)
    const id = 'copia-1'
    const { mkdirSync, writeFileSync } = await import('node:fs')
    mkdirSync(join(raiz, id, '.puzel'), { recursive: true })
    writeFileSync(join(raiz, id, '.puzel', 'taller.json'), JSON.stringify({ id, nombre: 'Copia', creado: '2026-12-20T00:00:00Z' }))
    const d = diagnosticar({ inv: { paginas: ['/', '/a'], huecos: ['x.ts'], notas: [] }, base, salida: '', compila: true, arma: true, fotos: { malas: 0, dice: '' } })
    const p = { id, nombre: 'Copia', tipo: 'otra', agente: 'opencode', modelo: 'opencode-go/hy4-flash', creado: '2026-12-20T00:00:00Z', fase: 'detenida', paso: 1, ahora: '', reglas: null, costo: 0, tokens: 0, cambios: [], error: '', hecha: false, aMedias: '', lento: false, gasto: { armar: 0, conservar: 0, reglas: 0 }, esperado: null, tope: 0.5, detalles: [], vueltas: 0, pausa: 'copia', diagnostico: d }
    ;(t as unknown as { escribir: (i: string, x: object) => void }).escribir(id, p)
    // dos arreglos parecidos hechos antes en este computador
    for (const [c, m] of [[0.03, 6], [0.05, 9]] as const) anotarMedida(raiz, { tipo: 'otra', base: true, modelo: 'opencode-go/hy4-flash', paginas: 2, costo: c, minutos: m, rasgos: soloRasgos(d) })
    const v = t.ver(id) as unknown as { enSimple: string[]; presupuestos: Record<string, { que: string; dice: string }> }
    expect(v.enSimple.join(' ')).toContain('1 parte necesita un servidor')
    expect(v.presupuestos['opencode-go/hy4-flash']).toMatchObject({ que: 'estimado' })
    expect(v.presupuestos['opencode/hy4-flash-free']!.dice).toMatch(/No cuesta/)
    expect(v.presupuestos['sonnet']).toMatchObject({ que: 'estimado', mismaIA: false })
    await t.cerrarTodo()
    rmSync(raiz, { recursive: true, force: true })
  })
})

it('el «dónde» de un detalle se dice en simple, también el guardado con el formato viejo', async () => {
  const { dondeEnSimple } = await import('../src/comprobar/pantalla')
  expect(dondeEnSimple('/ en la tablet')).toBe('La portada (la página de inicio), en la tablet')
  expect(dondeEnSimple('/precios, /blog/[slug] en el celular')).toBe('La página «precios» y la página de cada «blog», en el celular')
  expect(dondeEnSimple('/contacto')).toBe('La página «contacto»')
  expect(dondeEnSimple('La portada (la página de inicio), en la tablet')).toBe('La portada (la página de inicio), en la tablet')
})
