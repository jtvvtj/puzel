import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { Taller } from '../src/taller'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-charla-'))
const PATH = process.env.PATH
afterAll(() => void (process.env.PATH = PATH))
const con = { estilo: 'claro', agente: 'opencode', modelo: 'opencode-go/muse-ember-1.1' }

/** Un asistente de mentira: responde, cambia o gasta según lo que le piden. */
function asistente() {
  const bin = join(tmp, 'bin')
  mkdirSync(bin, { recursive: true })
  writeFileSync(join(bin, 'opencode'), `#!/bin/bash
p="\${2##*dice:}" # solo lo último que dijo la persona, no la conversación
gasta() { echo '{"type":"step_finish","part":{"cost":'$1',"tokens":{"input":10,"output":1}}}'; }
dice() { echo '{"type":"text","part":{"text":"'"$1"'"}}'; }
gasta 0.01
case "$p" in
  *"¿cuánto cuesta"*) dice "El envío cuesta 3 mil pesos." ;;
  *"gasta mucho"*) echo rojo > color.txt; for i in 1 2 3 4 5 6 7 8; do gasta 0.2; sleep 0.2; done; sleep 20 ;;
  *"botón azul"*) echo azul > color.txt; dice "Dejé el botón azul." ;;
  *) echo blanco > color.txt; mkdir -p dist; echo '{"scripts":{"build":"true"}}' > package.json; dice "Hecha." ;;
esac
`)
  chmodSync(join(bin, 'opencode'), 0o755)
  process.env.PATH = `${bin}:${PATH}`
}

it('conversa: responde sin cambiar, cambia, muestra antes y después, vuelve atrás y se detiene si gasta de más', async () => {
  asistente()
  const t = new Taller(join(tmp, 'apps'), ['node', 'x', 'mcp'])
  const listo = async (id: string) => {
    for (let i = 0; i < 150; i++) {
      await new Promise((ok) => setTimeout(ok, 100))
      const p = t.ver(id)
      if (!['trabajando', 'probando'].includes(p.fase)) return p
    }
    throw new Error('no terminó')
  }
  const { id } = t.crear({ ...con, tipo: 'pagina', nombre: 'Greda', descripcion: 'tazas' })
  const color = () => readFileSync(join(tmp, 'apps', id, 'color.txt'), 'utf8').trim()
  let p = await listo(id)
  expect(p).toMatchObject({ fase: 'lista', gasto: { armar: 0.01, conservar: 0, reglas: 0 }, cobro: 'plan', avisoGasto: 'Usó 1 centavo de dólar.' })
  expect(p.alEmpezar).toContain('No es un cobro aparte')
  expect(p.versiones.map((v) => v.texto)).toEqual(['La app quedó completa'])

  t.cambiar(id, 'Y ¿cuánto cuesta el envío?')
  p = await listo(id)
  expect(p.charla.map((m) => [m.de, m.texto])).toEqual([['tu', 'Y ¿cuánto cuesta el envío?'], ['puzel', 'El envío cuesta 3 mil pesos.']])
  expect(p).toMatchObject({ fase: 'lista', porAceptar: null, cambios: [] })

  t.cambiar(id, 'quiero el botón azul')
  p = await listo(id)
  expect(color()).toBe('azul')
  expect(p.porAceptar!.antes).not.toBe(p.porAceptar!.ahora)
  expect(p.charla.at(-1)!.texto).toBe('Dejé el botón azul.')
  await t.volver(id, undefined) // «Dejarla como estaba»
  expect([color(), t.ver(id).porAceptar]).toEqual(['blanco', null])

  // en una app que parte de otra, volver atrás también devuelve lo que hay que cuidar
  const aparte = join(tmp, 'apps', '.puzel', 'base', id)
  const inv = (quitado: object[]) => (mkdirSync(aparte, { recursive: true }), writeFileSync(join(aparte, 'inventario.json'), JSON.stringify({ version: 1, original: { repo: 'a/b' }, paginas: [], archivos: {}, huecos: [], llamadas: [], fotos: {}, notas: [], quitado })))
  inv([])
  t.cambiar(id, 'quiero el botón azul')
  await listo(id)
  inv([{ que: 'el corazón', pidio: 'saca el corazón' }])
  await t.volver(id, undefined)
  expect(JSON.parse(readFileSync(join(aparte, 'inventario.json'), 'utf8')).quitado).toEqual([])

  t.cambiar(id, 'quiero el botón azul')
  await listo(id)
  expect(t.aceptar(id).porAceptar).toBeNull()
  expect(color()).toBe('azul')
  t.cambiar(id, 'Vuelve a la versión anterior')
  p = await listo(id)
  expect(color()).toBe('blanco')

  t.cambiar(id, 'algo que gasta mucho')
  p = await listo(id)
  expect(p).toMatchObject({ fase: 'detenida', pausa: 'gasto', error: '' })
  expect(p.costo).toBeLessThan(1)
  expect(p.avisoGasto).toMatch(/más que lo normal, y me detuve para preguntarte.*¿Sigo, o la dejo así\?/)
  expect(p.aMedias).toContain('gasta mucho')
  await t.cerrarTodo()
}, 60_000)
