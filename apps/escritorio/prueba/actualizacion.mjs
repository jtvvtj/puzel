// Prueba de actualización: con la versión anterior de Puzel se dejan datos de prueba («sembrar»); después de instalar
// la nueva encima, se comprueba que siguen ahí y que Puzel abre («comprobar»). Saca fotos de cada paso.
//   node actualizacion.mjs sembrar   <programa> <semilla.json> <carpeta de fotos> [partida]
//   node actualizacion.mjs comprobar <programa> <semilla.json> <carpeta de fotos> [partida]
//   partida: solo la primera pantalla (Mac y Windows en GitHub, donde no hay Linux con qué seguir). Se revisa que la
//            carpeta de datos de Puzel y lo guardado en la pantalla sobrevivan al instalador nuevo.
//   sin «partida»: hasta Puzel con su motor; además se siembran el idioma y el tema (Ajustes), una app chica abierta
//            desde una carpeta (PUZEL_PRUEBA_APP=<carpeta>) y una nota en ella, y se revisa que el motor responda.
// Usa la carpeta de datos normal de Puzel (no PUZEL_DATOS): así se prueba lo mismo que vive una persona al actualizar.
// La semilla (qué se dejó y con qué versión) va en <semilla.json>, fuera de las carpetas de Puzel.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { _electron } from 'playwright-core'

const [que, programa, semilla, fotos, hasta = 'todo'] = process.argv.slice(2)
if (!['sembrar', 'comprobar'].includes(que) || !programa || !semilla || !fotos) throw new Error('uso: node actualizacion.mjs <sembrar|comprobar> <programa> <semilla.json> <fotos> [partida]')
mkdirSync(fotos, { recursive: true })
const MARCA = 'puzel-prueba-actualizacion'
const NOTA = 'Nota de prueba: tiene que seguir aquí después de actualizar Puzel.'
const env = { ...process.env, LANG: 'es_ES.UTF-8', LANGUAGE: 'es', PUZEL_PRUEBA: '1' }
delete env.PUZEL_DATOS
const a = await _electron.launch({ executablePath: programa, args: [...(process.env.PUZEL_SIN_AISLAMIENTO ? ['--no-sandbox'] : []), '--lang=es'], env, timeout: 120_000 })
const p = await a.firstWindow()
let n = 0
const foto = async (x) => {
  const f = join(fotos, `${String(++n).padStart(2, '0')}-${x}.png`)
  await p.screenshot({ path: f })
  console.log('foto', f)
}
let mal = 0
const di = (x, bien, extra = '') => (bien || mal++, console.log(bien ? 'bien' : 'MAL ', x, extra))
const titulo = () => p.locator('#h').textContent({ timeout: 2000 }).catch(() => '')
const motor = (ruta, cuerpo) => p.evaluate(async ([r, c]) => {
  const q = await fetch(`/__puzel/taller${r}`, { method: c ? 'POST' : 'GET', headers: { 'x-puzel-action': 'taller', 'content-type': 'application/json' }, ...(c ? { body: JSON.stringify(c) } : {}) })
  return { s: q.status, j: await q.json().catch(() => null) }
}, [ruta, cuerpo])

/** Como sistemas.mjs: de la primera pantalla hasta la ventana de Puzel (la primera vez, o al poner al día el motor). */
async function hastaPuzel() {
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
  // las páginas las entrega el motor: si la portada y el taller contestan, el motor responde
  for (let i = 0; i < 60; i++) {
    const r = await p.evaluate(async () => (await fetch('/').catch(() => null))?.status ?? 0).catch(() => 0)
    if (r === 200) break
    await p.waitForTimeout(2000)
  }
  await p.waitForTimeout(3000)
}

try {
  await p.waitForLoadState('domcontentloaded')
  await p.waitForTimeout(3000)
  const yo = await a.evaluate(({ app }) => ({ version: app.getVersion(), datos: app.getPath('userData') }))
  console.log('versión', yo.version, '· datos en', yo.datos)
  await foto(`${que}-partida`)
  if (que === 'sembrar') {
    const s = { version: yo.version, datos: yo.datos, archivo: join(yo.datos, `${MARCA}.txt`), marca: `${Date.now()}`, completa: hasta !== 'partida' }
    // un archivo en la carpeta de datos de Puzel y un dato guardado en la pantalla de partida
    mkdirSync(yo.datos, { recursive: true })
    writeFileSync(s.archivo, s.marca)
    await p.evaluate(([k, v]) => localStorage.setItem(k, v), [MARCA, s.marca])
    if (s.completa) {
      await hastaPuzel()
      // Ajustes: idioma inglés y tema oscuro, como los guarda la pantalla
      await p.evaluate(() => (localStorage.setItem('puzel-idioma', 'en'), localStorage.setItem('puzel-theme', 'dark')))
      s.ajustes = { idioma: 'en', tema: 'dark' }
      const carpeta = process.env.PUZEL_PRUEBA_APP
      if (carpeta) {
        const r = await motor('/abrir-carpeta', { ruta: carpeta, nombre: 'Prueba de actualización' })
        if (r.s === 200 && r.j?.id) {
          s.app = r.j.id
          const nota = await motor(`/apps/${s.app}/notas`, { texto: NOTA, ligada: { tipo: 'app' } })
          if (nota.s === 201) s.nota = nota.j?.id
          else console.log('aviso: esta versión no guardó la nota:', nota.s, JSON.stringify(nota.j).slice(0, 200))
        } else console.log('aviso: esta versión no abrió la carpeta de prueba:', r.s, JSON.stringify(r.j).slice(0, 200))
      }
      await p.reload()
      await p.waitForTimeout(4000)
      await foto('sembrado')
    }
    writeFileSync(semilla, JSON.stringify(s, null, 1))
    console.log('semilla', JSON.stringify(s))
  } else {
    if (!existsSync(semilla)) throw new Error(`No está la semilla ${semilla}: ¿corrió «sembrar»?`)
    const s = JSON.parse(readFileSync(semilla, 'utf8'))
    di(`la versión cambió (${s.version} → ${yo.version})`, yo.version !== s.version)
    if (process.env.PUZEL_VERSION_NUEVA) di(`es la versión esperada (${process.env.PUZEL_VERSION_NUEVA})`, yo.version === process.env.PUZEL_VERSION_NUEVA.replace(/^v/, ''))
    di('la carpeta de datos es la misma', yo.datos === s.datos, yo.datos)
    di('el archivo de la carpeta de datos sigue', existsSync(s.archivo) && readFileSync(s.archivo, 'utf8') === s.marca)
    di('lo guardado en la pantalla sigue', (await p.evaluate((k) => localStorage.getItem(k), MARCA)) === s.marca)
    di('se ve la primera pantalla o Puzel', !!(await titulo()) || p.url().startsWith('puzel://app/'))
    if (s.completa && hasta !== 'partida') {
      await hastaPuzel()
      const r = await p.evaluate(async () => (await fetch('/')).status)
      di('el motor responde', r === 200, `HTTP ${r}`)
      if (r === 200) console.log('MOTOR_RESPONDE')
      const aj = await p.evaluate(() => ({ idioma: localStorage.getItem('puzel-idioma'), tema: localStorage.getItem('puzel-theme'), lang: document.documentElement.lang, oscuro: document.documentElement.classList.contains('dark') }))
      di('el idioma elegido sigue (inglés)', aj.idioma === s.ajustes.idioma && aj.lang.startsWith('en'), JSON.stringify(aj))
      di('el tema elegido sigue (oscuro)', aj.tema === s.ajustes.tema && aj.oscuro)
      const apps = await motor('/apps')
      di('el taller contesta', apps.s === 200, `HTTP ${apps.s}`)
      if (s.app) {
        const lista = Array.isArray(apps.j) ? apps.j : (apps.j?.apps ?? [])
        di('la app de prueba sigue en Puzel', lista.some((x) => x?.id === s.app), s.app)
        if (s.nota) {
          const notas = await motor(`/apps/${s.app}/notas`)
          di('su nota sigue', (notas.j?.notas ?? []).some((x) => x.id === s.nota && x.texto === NOTA))
        }
      }
      await foto('actualizado')
    }
  }
  if (mal) throw new Error(`${mal} cosas no siguieron después de actualizar`)
  console.log('LISTO')
} catch (e) {
  await foto('error').catch(() => {})
  console.error(e)
  process.exitCode = 1
} finally {
  await a.close().catch(() => {})
}
