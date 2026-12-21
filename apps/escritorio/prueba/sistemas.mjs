// Abre Puzel ya armado (AppImage, .app o .exe) como lo haría alguien por primera vez y saca fotos de cada paso.
//   node sistemas.mjs <programa> <carpeta de datos> <carpeta de fotos> [hasta]
//   hasta: «partida» se queda en la primera pantalla (Mac y Windows en GitHub, donde no hay Linux con qué seguir);
//          si no se dice, sigue hasta la ventana de Puzel con el motor andando.
// Sale con error si Puzel no abre o el motor no contesta.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { _electron } from 'playwright-core'

const [programa, datos, fotos, hasta = 'todo'] = process.argv.slice(2)
if (!programa || !datos || !fotos) throw new Error('uso: node sistemas.mjs <programa> <datos> <fotos> [partida]')
mkdirSync(fotos, { recursive: true })
// PUZEL_SIN_AISLAMIENTO=1: abre como lo hace el AppImage en un Ubuntu que no deja aislar
// en español: Puzel sigue el idioma del sistema, y los computadores de GitHub están en inglés
const args = [...(process.env.PUZEL_SIN_AISLAMIENTO ? ['--no-sandbox'] : []), `--lang=${process.env.PUZEL_PRUEBA_IDIOMA ?? 'es'}`]
const a = await _electron.launch({ executablePath: programa, args, env: { ...process.env, LANG: process.env.PUZEL_PRUEBA_IDIOMA === 'en' ? 'en_US.UTF-8' : 'es_ES.UTF-8', LANGUAGE: process.env.PUZEL_PRUEBA_IDIOMA ?? 'es', PUZEL_PRUEBA: '1', PUZEL_DATOS: datos }, timeout: 120_000 })
const p = await a.firstWindow()
let n = 0
const foto = async (que) => {
  const f = join(fotos, `${String(++n).padStart(2, '0')}-${que}.png`)
  await p.screenshot({ path: f })
  console.log('foto', f)
}
const titulo = () => p.locator('#h').textContent({ timeout: 2000 }).catch(() => '')
try {
  await p.waitForLoadState('domcontentloaded')
  await p.waitForTimeout(3000)
  await foto('partida')
  console.log('dice:', await titulo())
  if (hasta === 'partida') {
    const t = await titulo()
    if (!t) throw new Error('No se ve la página de partida.')
  } else {
    // la primera vez: instalar el motor, revisar, elegir la IA y empezar
    const t0 = Date.now()
    let antes = ''
    while (!p.url().startsWith('puzel://app/')) {
      if (Date.now() - t0 > 900_000) throw new Error(`Se quedó en: ${await titulo()}`)
      const t = await titulo()
      if (t !== antes) (console.log('dice:', t), (antes = t), await foto(t.replace(/[^\wáéíóúñ]+/gi, '-').slice(0, 30) || 'paso'))
      const alerta = await p.locator('[role=alert]').textContent({ timeout: 300 }).catch(() => null)
      if (alerta) throw new Error(`Puzel dijo: ${alerta}`)
      const claude = p.getByRole('radio').and(p.locator('[value=claude]'))
      if (await claude.count()) await claude.check({ force: true })
      for (const b of ['Seguir', 'Empezar']) {
        const x = p.getByRole('button', { name: b, exact: true })
        if (await x.isVisible().catch(() => false) && await x.isEnabled().catch(() => false)) {
          await x.click()
          break
        }
      }
      await p.waitForTimeout(1500)
    }
    // las páginas las entrega el motor: si se ve la ventana con su terminal, el motor contesta
    await p.getByRole('button', { name: 'Abrir terminal' }).waitFor({ timeout: 120_000 })
    await p.waitForTimeout(4000)
    const r = await p.evaluate(async () => (await fetch('/')).status)
    if (r !== 200) throw new Error(`El motor contestó ${r}.`)
    console.log('MOTOR_RESPONDE')
    await foto('puzel')
  }
  console.log('LISTO')
} catch (e) {
  await foto('error').catch(() => {})
  console.error(e)
  process.exitCode = 1
} finally {
  await a.close().catch(() => {})
}
