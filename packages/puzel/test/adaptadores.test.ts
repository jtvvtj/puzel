/** El formato de los adaptadores de la Tienda de conexiones (docs/adaptadores.md): lo revisa para TODOS los que haya. */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { adaptadores, agregarAdaptador, CARPETA_ADAPTADORES, conexionesAgregadas } from '../src/adaptadores'
import { cargarConexiones } from '../src/conexiones'
import { PUZEL_ROOT } from '../src/paths'

const lista = adaptadores()
const catalogo = cargarConexiones()
const textos = (i: string, id: string) => {
  const f = join(PUZEL_ROOT, 'data', 'idiomas', i, `adaptador-${id}.json`)
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Record<string, string>) : {}
}

describe('formato de adaptadores', () => {
  it('hay al menos los tres de referencia', () => {
    expect(lista.map((a) => a.id)).toEqual(expect.arrayContaining(['correo-resend', 'openrouter', 'transbank-webpay']))
  })
  for (const a of lista) {
    describe(a.id, () => {
      const dir = join(CARPETA_ADAPTADORES, a.id)
      it('es una conexión activa del catálogo', () => {
        const c = catalogo.conexiones.find((x) => x.id === a.id)
        expect(c, `falta ${a.id} en data/conexiones/conexiones.yml`).toBeTruthy()
        expect(c!.estado).toBe('activo')
      })
      it('tiene módulo, servidor de mentira y prueba', () => {
        for (const f of [a.modulo, 'falso.ts', 'prueba.test.ts']) expect(existsSync(join(dir, f)), f).toBe(true)
        expect(readFileSync(join(dir, 'falso.ts'), 'utf8')).toMatch(/export function montarFalso\(/)
      })
      it('el módulo no depende de nada: solo node:* y fetch, y no trae claves', () => {
        const m = readFileSync(join(dir, a.modulo), 'utf8')
        const imports = [...m.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((x) => x[1]!)
        expect(imports.filter((x) => !x.startsWith('node:'))).toEqual([])
        expect(m).not.toMatch(/\benum\s|\bnamespace\s|constructor\s*\(\s*(private|public|readonly)/)
        // ninguna clave de verdad (re_..., sk_..., sk-or-...) dentro del código
        expect(m).not.toMatch(/\b(re_[A-Za-z0-9]{16,}|sk_(live|test)_[A-Za-z0-9]{8,}|sk-or-v1-[a-f0-9]{16,})/)
      })
      if (catalogo.conexiones.find((x) => x.id === a.id)?.categoria === 'pagos')
        it('si cobra: devuelve una clave estable del pago confirmado y su ejemplo entrega con primeraVez(r.clave)', () => {
          const m = readFileSync(join(dir, a.modulo), 'utf8')
          expect(m).toMatch(/export function primeraVez\(/)
          // algún resultado de la consulta del pago (no el aviso, que puede venir sin firma) trae `clave: string`
          const resultados = [...m.matchAll(/export interface (\w+) \{\n([\s\S]*?)\n\}/g)].filter(([, n]) => n !== 'Aviso' && n !== 'Evento')
          expect(resultados.filter(([, , cuerpo]) => /\n\s*clave: string/.test(cuerpo!)).map(([, n]) => n), 'falta `clave: string` en el resultado del pago').not.toEqual([])
          // el ejemplo de arriba entrega solo con «r.pagado && primeraVez(r.clave)» (o aprobado)
          expect(m.slice(0, m.indexOf('*/'))).toMatch(/\.(pagado|aprobado) && [^\n]*primeraVez\(\w+\.clave\)/)
        })
      it('sus textos están en los tres idiomas', () => {
        const claves = [a.uso, ...a.claves.map((c) => c.explica)]
        for (const i of ['es', 'en', 'zh']) for (const k of claves) expect([i, k, !!textos(i, a.id)[k]]).toEqual([i, k, true])
      })
    })
  }
})

describe('agregar a una app', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'puzel-adaptadores-'))
  afterAll(() => rmSync(raiz, { recursive: true, force: true }))
  const nueva = (puzel: boolean) => {
    const d = mkdtempSync(join(raiz, 'app-'))
    if (puzel) {
      mkdirSync(join(d, 'servidor'))
      writeFileSync(join(d, '.env.ejemplo'), 'ADMIN_EMAIL=\n')
    }
    return d
  }
  it('en una app de Puzel: copia a servidor/conexiones y anota las claves sin valor en .env.ejemplo', () => {
    const d = nueva(true)
    const r = agregarAdaptador(d, 'correo-resend', 'Resend')
    expect(r.archivo).toBe('servidor/conexiones/resend.ts')
    expect(r.ejemplo).toBe('.env.ejemplo')
    expect(readFileSync(join(d, r.archivo), 'utf8')).toContain('export async function enviarCorreo')
    const ej = readFileSync(join(d, '.env.ejemplo'), 'utf8')
    expect(ej).toMatch(/^ADMIN_EMAIL=\n\n# --- puzel:correo-resend ---/)
    expect(ej).toMatch(/^RESEND_API_KEY=$/m)
    expect(ej).toMatch(/^CORREO_DESDE=$/m)
    expect(existsSync(join(d, '.env'))).toBe(false)
    // otra vez: no duplica el bloque
    expect(agregarAdaptador(d, 'correo-resend', 'Resend').yaEstaba).toBe(true)
    expect(readFileSync(join(d, '.env.ejemplo'), 'utf8').match(/# --- puzel:correo-resend ---/g)).toHaveLength(1)
  })
  it('en otra carpeta: conexiones/ y .env.example', () => {
    const d = nueva(false)
    const r = agregarAdaptador(d, 'correo-resend', 'Resend')
    expect([r.archivo, r.ejemplo]).toEqual(['conexiones/resend.ts', '.env.example'])
  })
  it('«Terminar» sabe qué falta: las claves obligatorias que no están en .env', () => {
    const d = nueva(true)
    expect(conexionesAgregadas(d)).toEqual([])
    agregarAdaptador(d, 'correo-resend', 'Resend')
    expect(conexionesAgregadas(d)).toEqual([{ id: 'correo-resend', faltan: ['RESEND_API_KEY', 'CORREO_DESDE'] }])
    writeFileSync(join(d, '.env'), 'RESEND_API_KEY=re_x\nCORREO_DESDE=hola@x.cl\n')
    expect(conexionesAgregadas(d)).toEqual([{ id: 'correo-resend', faltan: [] }])
  })
  it('no escribe a través de un enlace ni conoce adaptadores inventados', () => {
    const d = nueva(true)
    const fuera = mkdtempSync(join(raiz, 'fuera-'))
    symlinkSync(fuera, join(d, 'servidor', 'conexiones'))
    expect(() => agregarAdaptador(d, 'correo-resend', 'Resend')).toThrow()
    expect(existsSync(join(fuera, 'resend.ts'))).toBe(false)
    expect(() => agregarAdaptador(nueva(true), 'no-existe', 'X')).toThrow()
    expect(() => agregarAdaptador(nueva(true), '../correo-resend', 'X')).toThrow()
  })
  it('seguridad: si el ejemplo de claves es un enlace (a .env o afuera), no lo sigue ni toca lo apuntado', () => {
    for (const apunta of ['.env', 'fuera']) {
      const d = nueva(false)
      const destino = apunta === '.env' ? join(d, '.env') : join(mkdtempSync(join(raiz, 'fuera-')), 'secreto.txt')
      writeFileSync(destino, 'RESEND_API_KEY=re_de_verdad\n')
      symlinkSync(destino, join(d, '.env.example'))
      expect(() => agregarAdaptador(d, 'correo-resend', 'Resend')).toThrow(/enlace/)
      expect(readFileSync(destino, 'utf8')).toBe('RESEND_API_KEY=re_de_verdad\n')
      expect(conexionesAgregadas(d)).toEqual([])
    }
  })
})

describe('la tienda en el taller y en «Terminar»', () => {
  it('el catálogo para la pantalla no trae las retiradas y marca las que tienen adaptador', async () => {
    const { catalogoParaPantalla } = await import('../src/conexiones-rutas')
    const c = catalogoParaPantalla()
    expect(c.conexiones.some((x) => x.id === 'github-models')).toBe(false)
    expect(c.paises[0]).toBe('global')
    expect(c.paises).toContain('CL')
    const w = c.conexiones.find((x) => x.id === 'transbank-webpay')!
    expect(w.adaptador?.claves.map((k) => k.nombre)).toEqual(['WEBPAY_AMBIENTE', 'WEBPAY_CODIGO_COMERCIO', 'WEBPAY_LLAVE_SECRETA'])
    expect(c.conexiones.find((x) => x.id === 'starken')!.adaptador).toBeNull()
  })
  it('la traducción de «qué hace» en español es la misma del catálogo (si cambias uno, cambia el otro)', () => {
    const d = join(PUZEL_ROOT, 'data', 'idiomas', 'es')
    const es = Object.assign({}, ...readdirSync(d).filter((f) => /^conexiones-(catalogo|region-[a-z-]+)\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(d, f), 'utf8')))) as Record<string, string>
    for (const c of catalogo.conexiones.filter((x) => x.estado === 'activo')) expect([c.id, es[`conexiones.cat.${c.id.replace(/-/g, '_')}.que_hace`]]).toEqual([c.id, c.que_hace])
  })
  it('«Lo obligatorio» pide conectar la cuenta hasta que estén las claves', async () => {
    const { queFalta } = await import('../src/pantallas')
    const d = mkdtempSync(join(tmpdir(), 'puzel-falta-'))
    try {
      mkdirSync(join(d, 'servidor'))
      agregarAdaptador(d, 'transbank-webpay', 'Transbank Webpay Plus')
      const pasos = () => queFalta(d, { hecha: true, fase: 'lista', reglas: null, detalles: [], inv: null, copia: null, pagina: true })
      const p = pasos().find((x) => x.id === 'conexion-transbank-webpay')!
      expect(p).toMatchObject({ titulo: 'Conectar tu cuenta de Transbank Webpay Plus', listo: false, hacer: 'conexion', conexion: 'transbank-webpay' })
      expect(p.porque).toContain('WEBPAY_LLAVE_SECRETA')
      writeFileSync(join(d, '.env'), 'WEBPAY_AMBIENTE=produccion\nWEBPAY_CODIGO_COMERCIO=597000000001\nWEBPAY_LLAVE_SECRETA=abc\n')
      expect(pasos().find((x) => x.id === 'conexion-transbank-webpay')!.listo).toBe(true)
    } finally {
      rmSync(d, { recursive: true, force: true })
    }
  })
})
