import { describe, expect, it } from 'vitest'
import { esDeCobrar, figuraDeIdea, figuraDePaso, figuraDePublicar, lugarDe, nombreCorto, obligatorio, serviciosDePublicar, serviciosPara, type ConexionCorta, type PasoFalta } from './terminar-tareas'

const paso = (id: string, listo: boolean, extra: Partial<PasoFalta> = {}): PasoFalta => ({ id, titulo: id, porque: '', listo, ...extra })
// los pasos de app_1_prueba: hecha y probada listas, un detalle, sin copia, sin correos y publicar
const PASOS = [paso('hecha', true), paso('probada', true), paso('detalles', false, { hacer: 'seguir' }), paso('copia', false, { hacer: 'copia' }), paso('correos', false, { hacer: 'correos' }), paso('publicar', false, { hacer: 'publicar' })]
const DETALLE = [{ donde: 'La portada (la página de inicio), en la tablet', que: 'el botón «Crear mi cuenta» no hace nada' }]

describe('Terminar B: lo obligatorio', () => {
  it('saca «publicar» (va en la columna de internet) y cuenta lo listo', () => {
    const o = obligatorio(PASOS, DETALLE)
    expect(o.tareas.map((t) => t.paso.id)).toEqual(['hecha', 'probada', 'detalles', 'copia', 'correos'])
    expect([o.listos, o.total, o.pendientes]).toEqual([2, 5, 3])
    expect(o.sigue?.id).toBe('detalles')
  })
  it('la primera sin hacer es la actual; las hechas, listas; el resto, por hacer', () => {
    expect(obligatorio(PASOS, DETALLE).tareas.map((t) => t.estado)).toEqual(['lista', 'lista', 'ahora', 'falta', 'falta'])
    const todo = obligatorio(PASOS.map((p) => ({ ...p, listo: true })))
    expect(todo.sigue).toBeNull()
    expect(todo.pendientes).toBe(0)
  })
  it('cada tarea lleva su ícono: app, frasco, tablet, GitHub, sobre', () => {
    expect(obligatorio(PASOS, DETALLE).tareas.map((t) => t.figura)).toEqual(['app', 'prueba', 'tablet', 'github', 'correo'])
    expect(figuraDePaso({ id: 'pagos' })).toBe('tarjeta')
    expect(figuraDePaso({ id: 'conexion-stripe' })).toBe('conexion')
    expect(figuraDePaso({ id: 'fotos' })).toBe('fotos')
    expect(figuraDePaso({ id: 'textos' })).toBe('textos')
  })
  it('el detalle que se ve mal usa el dibujo de la pantalla donde se vio (en cualquier idioma)', () => {
    expect(lugarDe('La portada (la página de inicio), en la tablet')).toBe('tablet')
    expect(lugarDe('Home page, on a phone')).toBe('celular')
    expect(lugarDe('首页，在手机上')).toBe('celular')
    expect(lugarDe('La portada, en el computador')).toBe('computador')
    expect(figuraDePaso({ id: 'detalles' }, [{ donde: 'Carrito, en el celular', que: 'x' }])).toBe('celular')
  })
  it('correos, pagos y conexiones agregadas ofrecen sus servicios', () => {
    const o = obligatorio([...PASOS, paso('pagos', false), paso('conexion-flow', false, { hacer: 'conexion', conexion: 'flow' })])
    expect(o.tareas.find((t) => t.paso.id === 'correos')?.servicios).toEqual({ tipo: 'correo' })
    expect(o.tareas.find((t) => t.paso.id === 'pagos')?.servicios).toEqual({ tipo: 'pagos' })
    expect(o.tareas.find((t) => t.paso.id === 'conexion-flow')?.servicios).toEqual({ tipo: 'conexion', id: 'flow' })
    expect(o.tareas.find((t) => t.paso.id === 'copia')?.servicios).toBeUndefined()
  })
})

describe('Terminar B: opcional e internet', () => {
  it('las ideas llevan un ícono que se reconoce', () => {
    expect(figuraDeIdea('Avisos')).toBe('aviso')
    expect(figuraDeIdea('Recordatorio antes de la cita')).toBe('aviso')
    expect(figuraDeIdea('Pago o abono al reservar')).toBe('tarjeta')
    expect(figuraDeIdea('Buscador de productos')).toBe('buscar')
    expect(figuraDeIdea('Reseñas y puntaje')).toBe('estrella')
    expect(figuraDeIdea('Seguimiento del envío')).toBe('envio')
    expect(figuraDeIdea('Modo oscuro')).toBe('oscuro')
    expect(figuraDeIdea('Subtítulos')).toBe('idiomas')
    expect(figuraDeIdea('Racha de días')).toBe('idea')
    expect(esDeCobrar('Pago o abono al reservar')).toBe(true)
    expect(esDeCobrar('Cupones')).toBe(false)
  })
  it('los pasos de publicar tienen ícono y los de correos y pagos sus servicios', () => {
    expect(['lugar', 'subir', 'disco', 'claves', 'correos', 'pagos', 'ia', 'probar', 'respaldos'].map(figuraDePublicar)).toEqual(['nube', 'subir', 'disco', 'claves', 'correo', 'tarjeta', 'ia', 'probar', 'respaldos'])
    expect(figuraDePublicar(undefined)).toBe('nube')
    expect(serviciosDePublicar('correos')).toEqual({ tipo: 'correo' })
    expect(serviciosDePublicar('disco')).toBeUndefined()
  })
})

describe('Terminar B: servicios con su logo', () => {
  const c = (id: string, nombre: string, categoria: string, paises: string[]): ConexionCorta => ({ id, nombre, categoria, paises })
  const CAT = [
    c('stripe', 'Stripe', 'pagos', ['global']), c('paypal', 'PayPal', 'pagos', ['global']), c('mercado-pago', 'Mercado Pago', 'pagos', ['AR', 'CL']),
    c('transbank-webpay', 'Transbank Webpay Plus', 'pagos', ['CL']), c('conekta', 'Conekta', 'pagos', ['MX']),
    c('gmail', 'Gmail', 'mensajes', ['global']), c('correo-resend', 'Resend (correo)', 'mensajes', ['global']), c('telegram', 'Telegram (bots)', 'mensajes', ['global']),
    c('correo-argentino', 'Correo Argentino', 'envios', ['AR']),
  ]
  it('correos: Resend primero (la app ya lo usa), solo los de mandar correos', () => {
    expect(serviciosPara({ tipo: 'correo' }, CAT).map((x) => x.id)).toEqual(['correo-resend', 'gmail'])
  })
  it('cobrar: primero los del país de la persona, después los de todo el mundo', () => {
    expect(serviciosPara({ tipo: 'cobrar' }, CAT, 'CL').map((x) => x.id)).toEqual(['mercado-pago', 'transbank-webpay', 'stripe'])
    expect(serviciosPara({ tipo: 'cobrar' }, CAT, 'MX').map((x) => x.id)).toEqual(['conekta', 'stripe', 'paypal'])
    expect(serviciosPara({ tipo: 'cobrar' }, CAT, '').map((x) => x.id)).toEqual(['stripe', 'paypal', 'mercado-pago'])
  })
  it('pagos de la app: Mercado Pago primero (ya sabe cobrar con él), luego los del país', () => {
    expect(serviciosPara({ tipo: 'pagos' }, CAT, 'MX').map((x) => x.id)).toEqual(['mercado-pago', 'conekta', 'stripe'])
  })
  it('una conexión agregada: esa sola', () => {
    expect(serviciosPara({ tipo: 'conexion', id: 'stripe' }, CAT).map((x) => x.id)).toEqual(['stripe'])
    expect(serviciosPara({ tipo: 'conexion', id: 'no-existe' }, CAT)).toEqual([])
  })
  it('el nombre del chip va corto', () => {
    expect(nombreCorto('Resend (correo)')).toBe('Resend')
    expect(nombreCorto('Telegram (bots)')).toBe('Telegram')
    expect(nombreCorto('DIAN – Factura electrónica')).toBe('DIAN')
    expect(nombreCorto('Transbank Webpay Plus')).toBe('Transbank Webpay Plus')
  })
})
