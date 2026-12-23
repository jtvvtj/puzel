import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { anotar, carpetaValida, conversacionesDe } from '../src/abiertas'
import { cortarSalidas, leyoCorreo, marcarLeido, quitarMarca } from '../src/correo-leido'
import { Taller } from '../src/taller'

const casa = mkdtempSync(join(tmpdir(), 'puzel-casa-'))
const raiz = join(casa, 'Puzel')
const mia = join(casa, 'proyectos', 'mi-tienda')
const antes = process.env.HOME
beforeAll(() => {
  process.env.HOME = casa
  mkdirSync(join(mia, 'src'), { recursive: true })
  writeFileSync(join(mia, 'package.json'), '{"name":"mi-tienda"}')
  writeFileSync(join(mia, 'src', 'index.ts'), 'export const hola = 1\n')
  writeFileSync(join(mia, '.env'), 'CLAVE=secreta\n')
  writeFileSync(join(mia, 'AGENTS.md'), 'mis instrucciones\n')
  mkdirSync(raiz, { recursive: true })
})
afterAll(() => {
  process.env.HOME = antes
  rmSync(casa, { recursive: true, force: true })
})

it('no deja abrir todo el disco, tu carpeta personal, la de Puzel ni carpetas del sistema', () => {
  for (const p of ['/', casa, raiz, join(raiz, 'x'), '/etc', '/mnt/c', '/mnt/c/Users', '/mnt/c/Windows/System32', '/mnt/c/Users/x/.ssh', '/mnt/c/Users/x/Documents', join(casa, '.ssh')]) {
    mkdirSync(p.startsWith(casa) ? p : tmpdir(), { recursive: true })
    expect(() => carpetaValida(p, raiz), p).toThrow()
  }
  expect(carpetaValida(mia, raiz)).toBe(mia)
  expect(() => carpetaValida('relativa/x', raiz)).toThrow()
})

it('abre una carpeta tuya donde está, guarda versiones aparte y al quitarla no la borra', async () => {
  const t = new Taller(raiz, ['node'])
  const v = t.abrirCarpeta({ ruta: mia })
  expect(v.carpeta).toBe(mia)
  expect(v.abierta).toBe(true)
  expect(t.lista().map((p) => p.id)).toContain(v.id)
  // abrirla otra vez no la duplica
  expect(t.abrirCarpeta({ ruta: mia }).id).toBe(v.id)
  expect(t.lista().filter((p) => p.id === v.id)).toHaveLength(1)
  // nada de Puzel se escribe dentro de tu carpeta
  await new Promise((ok) => setTimeout(ok, 300))
  expect(existsSync(join(mia, '.puzel'))).toBe(false)
  expect(t.ver(v.id).versiones.length).toBe(1)
  // lo que es solo para apps de Puzel no corre
  await expect(Promise.resolve().then(() => t.esAbierta(v.id))).resolves.toBe(true)
  const suyas = conversacionesDe(t.raiz, v.id)
  for (const d of suyas) mkdirSync(d, { recursive: true })
  // otra app con el mismo nombre no puede heredar el acceso a tus cuentas
  const acceso = join(t.raiz, '.puzel', 'servicios', 'apps', `${v.id}.json`)
  mkdirSync(dirname(acceso), { recursive: true })
  writeFileSync(acceso, '{"correo":"c1"}')
  marcarLeido(t.raiz, v.id)
  await t.borrar(v.id, { confirmo: v.nombre })
  expect(suyas.filter((d) => existsSync(d))).toEqual([])
  expect(existsSync(acceso)).toBe(false)
  expect(t.lista().map((p) => p.id)).not.toContain(v.id)
  expect(readFileSync(join(mia, 'src', 'index.ts'), 'utf8')).toBe('export const hola = 1\n')
  expect(readFileSync(join(mia, 'AGENTS.md'), 'utf8')).toBe('mis instrucciones\n')
  expect(existsSync(join(mia, '.env'))).toBe(true)
  // lo que la IA pudo dejar escrito de una cuenta sigue en la carpeta: al abrirla de nuevo sigue con cuidado
  const otra = t.abrirCarpeta({ ruta: mia })
  expect(leyoCorreo(t.raiz, otra.id)).toBe(true)
  // y sin el programa de escritorio su vista no se abre
  await expect(t.abrir(otra.id)).rejects.toThrow('programa de escritorio')
  quitarMarca(t.raiz, otra.id)
  await t.borrar(otra.id, { confirmo: otra.nombre })
})

it('una app nueva de Puzel no puede tomar el nombre de una carpeta abierta', () => {
  const a = anotar(raiz, mia)
  expect(a.id).toBe('mi-tienda')
  expect(existsSync(join(raiz, 'mi-tienda'))).toBe(false)
})

it('sin el programa de escritorio, la vista se cierra si la app se marca, también mientras abre', async () => {
  const t = new Taller(raiz, ['node'])
  mkdirSync(join(raiz, 'velas', '.puzel'), { recursive: true })
  writeFileSync(join(raiz, 'velas', '.puzel', 'taller.json'), JSON.stringify({ nombre: 'Velas', tipo: 'pagina', agente: 'claude', modelo: 'haiku', fase: 'lista', hecha: true, creado: new Date().toISOString() }))
  const v = t as unknown as { vistas: Map<string, object>; encender(id: string): Promise<unknown> }
  let alAbrir = () => {}
  v.encender = async (id) => (v.vistas.set(id, { url: 'http://127.0.0.1:1' }), alAbrir())
  await t.abrir('velas')
  expect(v.vistas.has('velas')).toBe(true)
  marcarLeido(raiz, 'velas')
  expect(await cortarSalidas(raiz, 'velas')).toBe(true)
  expect(v.vistas.has('velas')).toBe(false)
  await expect(t.abrir('velas')).rejects.toThrow('programa de escritorio')
  quitarMarca(raiz, 'velas')
  alAbrir = () => marcarLeido(raiz, 'velas')
  await expect(t.abrir('velas')).rejects.toThrow('programa de escritorio')
  expect(v.vistas.has('velas')).toBe(false)
  // con el programa, que sí cuida la vista, se abre
  process.env.PUZEL_ESCRITORIO = '1'
  try {
    await t.abrir('velas')
    expect(v.vistas.has('velas')).toBe(true)
  } finally {
    delete process.env.PUZEL_ESCRITORIO
  }
})
