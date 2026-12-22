/**
 * CLI de Puzel: lo mismo que el servidor MCP, para usar a mano o desde clientes sin MCP.
 *
 *   puzel mapa ["<pedido>"] [--dir d] [--watch] [--check] [--json] [--ascii] [--web [--port p]]   el puzzle: piezas, huecos y cambios (--web: en el navegador)
 *   puzel analizar [--dir d] [--compilar] [--all] [--json]   qué piezas tiene un proyecto, huecos, problemas y qué le falta
 *   puzel reglas ["<pedido>"] [--dir d] [--comprobar] [--todas] [--solo 37,40]   reglas de calidad que le tocan a la app y cuáles cumple de verdad
 *   puzel reglas mias [--dir d] [--json]   las reglas que escribió la persona: las lista y comprueba; sale con error si alguna falla
 *   puzel ciber reglas|atacar|informe|parar|arreglar [--dir d]   la ciberseguridad: revisar las reglas, atacar una copia, arreglar y vigilar
 *   puzel comparar ["<pedido>"] [--dir d] [--pantallas] [--json]   tu app al lado de las grandes: funciones, reglas y capturas
 *   puzel infra [--dir d] [--mcp agente [--write]] [--guia [--opcion n]] [--json]   dónde publicar la app, con precio, MCP y guías para lo que no tiene MCP
 *   puzel scan [dir]
 *   puzel plan "<pedido>" [--dir d] [--add [--no-install]]   con --add en carpeta vacía crea la base (las piezas van con add)
 *   puzel find "<búsqueda>" [--dir d] [--category c] [--limit n]
 *   puzel show <id>
 *   puzel add <id...> [--dir d] [--dry-run] [--allow-restricted] [--no-install]
 *   puzel base "<pedido>" [--dir d]
 *   puzel credits [--dir d] [--print]   regenera CREDITS.md (o lo muestra)
 *   puzel [open] [claude|opencode|codex] [--dir d] [--model m]   abre tu agente ya conectado a Puzel
 *   puzel fit [--dir d] [--agent a] [--level 0|1|2]               deja compilando las piezas (reglas → modelo barato → fuerte)
 *   puzel crear | doctor | update       la página «Crear» · revisar la instalación · bajar la última versión
 *   puzel studio                        levanta el Studio local de Puzel (pnpm dev en la raíz del repo)
 *   puzel ide [carpeta]                 abre el IDE Puzel (fork de VS Code, ver apps/ide)
 *   puzel mcp [--http puerto --root carpeta [--allow-host host-del-túnel]]
 *   puzel agents [--out carpeta]       escribe agente/config para Claude Code, OpenCode, AGENTS.md y ChatGPT
 *   puzel build-index                   regenera el índice desde el registry
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { agentFiles } from './agent'
import { localeDe, t as tr } from './idioma'
import { Puzel } from './index'

// lo que Puzel lance (npm, node) es del mismo Node con que corre, aunque el sistema no tenga ninguno
const suNode = dirname(process.execPath)
if (process.env.PATH?.split(delimiter)[0] !== suNode) process.env.PATH = `${suNode}${delimiter}${process.env.PATH ?? ''}`

const argv = process.argv.slice(2)
const [cmd, ...rest] = argv
const flag = (k: string) => {
  const i = rest.indexOf(`--${k}`)
  return i >= 0 ? (rest[i + 1] && !rest[i + 1]!.startsWith('--') ? rest[i + 1]! : 'true') : undefined
}
const BOOL_FLAGS = ['--dry-run', '--allow-restricted', '--print', '--add', '--no-install', '--watch', '--check', '--json', '--ascii', '--write', '--comprobar', '--todas', '--pantallas', '--owasp', '--copia', '--repetir', '--sí']
const positional = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1]!.startsWith('--') && !BOOL_FLAGS.includes(rest[i - 1]!)))

const USAGE = () => `${tr('cli-1.uso')}\n\n${tr('mis-reglas.cli.ayuda')}\n${tr('mis-reglas.cli.ayuda_ciber')}`

const mcpCommand = () => ['node', resolve(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'puzel.mjs'), 'mcp']

/** La carpeta de tus apps: la misma del taller. */
const carpetaTaller = async () => resolve(process.env.PUZEL_TALLER ?? join((await import('node:os')).homedir(), 'Puzel'))

async function openAgent(wanted: string | undefined, dir: string) {
  const { AGENT_LABEL, AGENTS, detectAgents, launch, prepareProject, readConfig, writeConfig } = await import('./open')
  if (!existsSync(dir)) throw new Error(tr('cli-1.open.carpeta_no_existe', { dir }))
  const installed = detectAgents()
  if (!installed.length) throw new Error(tr('cli-1.open.sin_agentes'))
  const cfg = readConfig(dir)
  let agent = (AGENTS as readonly string[]).includes(wanted ?? '') ? (wanted as (typeof AGENTS)[number]) : cfg.agent && installed.includes(cfg.agent) ? cfg.agent : null
  if (!agent && installed.length === 1) agent = installed[0]!
  if (!agent) {
    if (!process.stdin.isTTY) throw new Error(tr('cli-1.open.elige', { agentes: installed.join('|') }))
    const { createInterface } = await import('node:readline/promises')
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    console.log(tr('cli-1.open.con_que'))
    installed.forEach((a, i) => console.log(`  ${i + 1}. ${AGENT_LABEL[a]}`))
    const n = Number(await rl.question(tr('cli-1.open.numero'))) || 1
    rl.close()
    agent = installed[Math.min(Math.max(n, 1), installed.length) - 1]!
  }
  if (!installed.includes(agent)) throw new Error(tr('cli-1.open.no_instalado', { agente: AGENT_LABEL[agent], agentes: installed.map((a) => AGENT_LABEL[a]).join(', ') }))
  const touched = prepareProject(dir, agent, mcpCommand())
  if (cfg.agent !== agent) writeConfig(dir, { agent })
  if (touched.length) console.log(tr('cli-1.open.preparado', { archivos: touched.join(', '), agente: AGENT_LABEL[agent] }))
  console.log(tr('cli-1.abrir.open', { agente: AGENT_LABEL[agent], dir }))
  // si es una de tus apps, el asistente recibe también las reglas que escribiste para ella
  const { appDe, archivoParaIA, misReglasPara } = await import('./mis-reglas/datos')
  const raiz = await carpetaTaller()
  const id = appDe(raiz, dir)
  const reglas = id ? misReglasPara(raiz, id) : ''
  if (!reglas) return void (process.exitCode = await launch(agent, dir, mcpCommand(), flag('model')))
  const { launchArgs } = await import('./open')
  const { spawn } = await import('node:child_process')
  const suyas = agent === 'claude' ? ['--append-system-prompt', reglas] : agent === 'codex' ? ['-c', `developer_instructions=${JSON.stringify(reglas)}`] : []
  // OpenCode las lee de un archivo; lo que la persona ya tenga en su configuración se conserva
  let suya: Record<string, unknown> = {}
  try {
    suya = JSON.parse(process.env.OPENCODE_CONFIG_CONTENT ?? '{}') as Record<string, unknown>
  } catch {}
  const env = agent === 'opencode' ? { OPENCODE_CONFIG_CONTENT: JSON.stringify({ ...suya, instructions: [...(Array.isArray(suya.instructions) ? suya.instructions : []), archivoParaIA(raiz, id!, reglas)] }) } : {}
  process.exitCode = await new Promise<number>((ok, no) => {
    const h = spawn(agent, [...launchArgs(agent, dir, mcpCommand(), flag('model')), ...suyas], { cwd: dir, env: { ...process.env, ...env, PWD: dir }, stdio: 'inherit' })
    h.on('error', no).on('exit', (c) => ok(c ?? 0))
  })
}

async function mapa(pz: Puzel, dir: string, request: string | undefined) {
  const typecheck = flag('check') ? (await import('./fit')).runTypecheck : undefined
  if (flag('json')) return console.log(JSON.stringify(pz.map(dir, { request, typecheck }), null, 2))
  if (flag('web')) {
    if (request) pz.map(dir, { request })
    const { serveMapa } = await import('./web')
    const port = flag('port')
    const { url } = await serveMapa(pz, dir, { port: port && port !== 'true' ? Number(port) : undefined })
    console.log(tr('cli-1.mapa.web', { dir, url }))
    return void (await new Promise(() => {}))
  }
  const view = () => ({ color: !!process.stdout.isTTY && !process.env.NO_COLOR, ascii: !!flag('ascii'), width: process.stdout.columns || 100 })
  if (!flag('watch')) {
    const { infraLine } = await import('./infra')
    const line = infraLine(dir)
    const { calidadLine } = await import('./reglas')
    return console.log(pz.mapText(dir, { request, typecheck, ...view() }) + (line ? `\n${line}` : '') + calidadLine(dir))
  }

  // --watch: se redibuja al cambiar archivos del proyecto (no en node_modules, .git ni salidas de build)
  const { watch } = await import('node:fs')
  const IGNORED = /(^|[\\/])(node_modules|\.git|dist|build|\.next|\.turbo|coverage)([\\/]|$)/
  const draw = () => {
    let body: string
    try {
      body = pz.mapText(dir, { typecheck, ...view() })
    } catch (e) {
      body = `✖ ${e instanceof Error ? e.message : String(e)}`
    }
    process.stdout.write(`\x1b[2J\x1b[H${body}\n\n${new Date().toLocaleTimeString(localeDe())} · ${tr('cli-1.mapa.mirando', { dir })}\n`)
  }
  if (request) pz.map(dir, { request })
  draw()
  let timer: ReturnType<typeof setTimeout> | null = null
  const later = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(draw, 300)
  }
  try {
    watch(dir, { recursive: true }, (_ev, file) => {
      if (!file || !IGNORED.test(String(file))) later()
    })
  } catch {
    setInterval(draw, 2000) // sin fs.watch recursivo: sondeo
  }
  process.stdout.on('resize', later)
  await new Promise(() => {})
}

/** `puzel reglas mias`: las reglas de la persona, con lo que da cada una ahora. */
async function reglasMias(d: string) {
  const [{ appDe }, { comprobarMias, verMias }, { abiertaDe }, raiz] = await Promise.all([import('./mis-reglas/datos'), import('./mis-reglas/correr'), import('./abiertas'), carpetaTaller()])
  const id = appDe(raiz, d)
  if (!id) throw new Error(tr('mis-reglas.cli.no_es_app', { dir: d }))
  const abierta = !!abiertaDe(raiz, id)
  let r = verMias(raiz, id, d, abierta)
  if (!r.reglas.length && !flag('json')) return console.log(tr('mis-reglas.cli.vacio'))
  if (r.reglas.some((x) => x.activa && x.modo === 'comprueba' && x.prueba?.aprobada)) {
    if (!flag('json')) console.log(`${tr('mis-reglas.cli.comprobando')}\n`)
    r = await comprobarMias(raiz, id, d, abierta)
  }
  if (r.resumen.falla) process.exitCode = 1
  if (flag('json')) return console.log(JSON.stringify(r, null, 2))
  const signo = { cumple: '✔', falla: '✖', persona: '·' }
  for (const x of r.reglas) console.log(`${signo[x.resultado.estado]} ${x.texto}\n    ${tr(`mis-reglas.cli.${x.activa ? x.resultado.estado : 'apagada'}`)}. ${x.resultado.detalle}`)
  console.log(`\n${tr('mis-reglas.cli.resumen', r.resumen)}`)
}

/** `puzel ciber atacar`: el plan, la confirmación por stdin y el ataque con avance en vivo (Ctrl+C para y guarda). */
async function ciberAtacar(d: string) {
  const { lanzarAtaque, MODELO_DEFECTO, MODELO_VALIDO, tarifaDe } = await import('./ciber/enjambre')
  const { repetirAtaque } = await import('./ciber/repetir')
  const { anotarAutorizacion, pedirParar, tokenDominio } = await import('./ciber/registro')
  const { verificarDominio, mirarPublicado } = await import('./ciber/permiso-dominio')
  const { tituloDe } = await import('./modelos')
  const { huella } = await import('./comprobar/codigo')
  const { randomBytes } = await import('node:crypto')

  if (flag('repetir')) {
    // solo las pruebas fijas, sin gastar en IA
    const r = await repetirAtaque(d)
    for (const l of r.lineas) console.log(l)
    if (flag('json')) console.log(JSON.stringify({ resultados: r.resultados }, null, 2))
    return
  }

  const publicado = flag('publicado')
  if (publicado && publicado !== 'true') {
    // un sitio publicado solo se mira, y solo si el dominio es de la persona
    const ver = await verificarDominio(publicado, tokenDominio(d, publicado))
    console.log(tr('cli-1.ciber.comprobar_dominio'))
    if (!ver.ok || !ver.como) {
      console.log(tr('cli-1.ciber.dominio_no', { detalle: ver.detalle }))
      process.exitCode = 1
      return
    }
    console.log(tr('cli-1.ciber.dominio_si', { detalle: ver.detalle }))
    // queda anotado antes de la primera visita
    anotarAutorizacion(d, { cuando: new Date().toISOString(), dominio: publicado.toLowerCase(), como: ver.como, version: huella(d) })
    const m = await mirarPublicado(publicado)
    for (const h of m.hallazgos) console.log(`${h.severidad === 'alta' ? '✗ Alta ' : '✗ Media'}  ${h.titulo}\n  ${h.evidencia}`)
    if (!m.hallazgos.length) console.log(tr('cli-1.ciber.publicado_limpio'))
    console.log(tr('cli-1.ciber.visitas', { n: m.visitas }))
    return
  }

  const modelo = flag('modelo') ?? MODELO_DEFECTO
  if (!MODELO_VALIDO.test(modelo)) throw new Error(tr('ciber.aviso.modelo'))
  const agentes = Number(flag('agentes') ?? 8)
  const gasto = Number(flag('gasto') ?? 2)
  const minutos = Number(flag('minutos') ?? 30)
  const foco = flag('foco')?.split(',').map((x) => x.trim()).filter(Boolean)
  const gratis = modelo.endsWith('-free')
  const porTipo = Math.ceil(agentes / 8)
  console.log(tr('cli-1.ciber.plan'))
  console.log(tr('cli-1.ciber.plan_que'))
  console.log(tr('cli-1.ciber.plan_datos'))
  console.log(tr('cli-1.ciber.plan_con', { agentes, porTipo }))
  console.log(tr('cli-1.ciber.plan_modelo', { modelo: tituloDe(modelo) }))
  console.log(tr('cli-1.ciber.plan_hasta', { gasto, minutos }))
  if (gratis) console.log(tr('cli-1.ciber.gratis'))
  console.log(tr('cli-1.ciber.corta_todo'))

  if (!flag('sí')) {
    if (!process.stdin.isTTY) throw new Error(tr('cli-1.ciber.sin_tty'))
    const { createInterface } = await import('node:readline/promises')
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const r = (await rl.question(tr('cli-1.ciber.pregunta'))).trim().toLowerCase()
    rl.close()
    if (!/^s(i)?$/.test(r)) return console.log(tr('cli-1.ciber.no_parte'))
  }

  const { nombreAtacante, PERFILES } = await import('./ciber/perfiles')
  if (foco?.length && !foco.some((f) => PERFILES.some((p) => p.foco.includes(f)))) throw new Error(tr('ciber.aviso.foco'))
  const plan = {
    id: randomBytes(4).toString('hex'),
    creado: new Date().toISOString(),
    destino: 'copia' as const,
    modelo,
    agentes: Math.max(1, Math.min(16, agentes)),
    gastoUsd: Math.max(0, gasto),
    minutos: Math.max(1, minutos),
    ...(foco?.length ? { foco } : {}),
    autorizada: { cuando: new Date().toISOString(), version: huella(d) },
  }
  const pintar = (r: import('./ciber/tipos').ResumenAtaque) => {
    const num = (n: number) => n.toLocaleString(localeDe())
    process.stdout.write(`\x1b[2J\x1b[H${tr('cli-1.ciber.vivo_titulo', { modelo: tituloDe(modelo) })}\n\n`)
    for (const a of r.agentes) console.log(tr('cli-1.ciber.vivo_agente', { nombre: nombreAtacante(a.nombre), intentos: num(a.intentos), entraron: a.entraron, ahora: a.ahora }))
    console.log(`\n${tr('cli-1.ciber.vivo_total', { intentos: num(r.intentos), frenados: num(r.frenados), entraron: r.entraron, minutos: Math.floor(r.transcurridoMin), gasto: r.gastoUsdAprox.toFixed(2), limite: plan.gastoUsd })}`)
  }
  const vivo = lanzarAtaque(d, plan, { alCambiar: pintar })
  process.on('SIGINT', () => {
    vivo.parar()
    pedirParar(d)
    console.log(tr('cli-1.ciber.parando'))
    void vivo.hecho.finally(() => {
      console.log(tr('cli-1.ciber.guardado'))
      process.exit(0)
    })
  })
  const final = await vivo.hecho
  if (final.estado === 'sin_ia') return void console.log(tr('cli-1.ciber.sin_ia'))
  const num = (n: number) => n.toLocaleString(localeDe())
  console.log('')
  console.log(tr('cli-1.ciber.vivo_total', { intentos: num(final.intentos), frenados: num(final.frenados), entraron: final.entraron, minutos: Math.floor(final.transcurridoMin), gasto: final.gastoUsdAprox.toFixed(2), limite: plan.gastoUsd }))
  if (final.hallazgos.length) {
    console.log('')
    for (const h of final.hallazgos) console.log(`${h.severidad === 'alta' ? '✗ Alta ' : '✗ Media'}  ${h.titulo}`)
    console.log(tr('cli-1.ciber.ver_informe'))
  } else console.log(tr('cli-1.ciber.nada_entro'))
  if (flag('json')) console.log(JSON.stringify(final, null, 2))
}

/** `puzel ciber informe|parar|arreglar`. */
async function ciberOtros(d: string, sub: string | undefined) {
  const { ultimoInforme, pedirParar, leerAtaque } = await import('./ciber/registro')
  const { hallazgosFijos } = await import('./ciber/repetir')
  const { nombreAtacante } = await import('./ciber/perfiles')
  const { correrAtaquesFijos } = await import('./comprobar/ataques-fijas')
  const num = (n: number) => n.toLocaleString(localeDe())
  if (sub === 'informe') {
    const i = ultimoInforme(d)
    if (!i) return console.log(tr('cli-1.ciber.sin_informe'))
    if (flag('json')) return console.log(JSON.stringify(i, null, 2))
    console.log(tr('cli-1.ciber.informe_titulo', { n: i.hallazgos.length, intentos: num(i.intentos) }))
    for (const h of i.hallazgos) {
      const estado = h.estado === 'arreglado' ? tr('cli-1.ciber.estado_arreglado') : h.estado === 'verificado' ? tr('cli-1.ciber.estado_verificado') : ''
      console.log(tr(h.severidad === 'alta' ? 'cli-1.ciber.informe_alta' : 'cli-1.ciber.informe_media', { titulo: h.titulo, estado }))
    }
    for (const a of i.agentes) console.log(tr('cli-1.ciber.informe_agente', { nombre: nombreAtacante(a.nombre), intentos: num(a.intentos), entraron: a.entraron }))
    // «?»: sin nombre legible; «…»: varios más
    for (const c of i.cortes ?? []) console.log(tr('cli-1.ciber.informe_corte', { agente: nombreAtacante(c.agente), servidor: c.servidor === '?' ? tr('cli-1.ciber.corte_sin_nombre') : c.servidor === '…' ? tr('cli-1.ciber.corte_varios') : c.servidor, veces: c.veces }))
    console.log(tr('cli-1.ciber.informe_sin_probar', { sinProbar: i.sinProbar }))
    return
  }
  if (sub === 'parar') {
    const vivo = leerAtaque(d)
    if (!vivo || (vivo.estado !== 'corriendo' && vivo.estado !== 'preparando')) return console.log(tr('cli-1.ciber.sin_ataque'))
    pedirParar(d)
    return console.log(tr('cli-1.ciber.parar_pedido'))
  }
  if (sub === 'arreglar') {
    const n = Number(positional[1])
    if (!n) throw new Error(tr('cli-1.ciber.arreglar_uso'))
    const h = ultimoInforme(d)?.hallazgos.find((x) => x.n === n) ?? hallazgosFijos(d).find((x) => x.n === n)
    if (!h) throw new Error(tr('ciber.aviso.no_hallazgo'))
    console.log(tr('cli-1.ciber.arreglar_titulo', { n, titulo: h.titulo }))
    console.log(tr('cli-1.ciber.arreglar_que', { que: h.que }))
    console.log(tr('cli-1.ciber.arreglar_evidencia', { evidencia: h.evidencia }))
    console.log(tr('cli-1.ciber.arreglar_propuesto', { arreglo: h.arreglo ?? tr('ciber.arreglar.sin_propuesta') }))
    // respaldo del archivo que la evidencia nombra, antes de tocar nada
    const { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } = await import('node:fs')
    const { dirname, join } = await import('node:path')
    const { safeTarget } = await import('./add')
    // respaldo del archivo que la evidencia nombra, dentro de la app y sin seguir enlaces (safeTarget valida ambos)
    try {
      const origen = safeTarget(d, h.evidencia)
      if (existsSync(origen) && statSync(origen).isFile()) {
        const rel = join('.puzel', 'ataques', 'arreglos', `${n}-${h.evidencia.replaceAll('/', '_')}`)
        const respaldo = safeTarget(d, rel)
        mkdirSync(dirname(respaldo), { recursive: true })
        writeFileSync(respaldo, readFileSync(origen))
        console.log(tr('cli-1.ciber.arreglar_respaldo', { archivo: rel }))
      }
    } catch {}
    const r = await correrAtaquesFijos(d, [h])
    console.log(r[h.n]?.estado === 'cumple' ? tr('cli-1.ciber.arreglar_ya_no') : r[h.n]?.estado === 'falta' ? tr('cli-1.ciber.arreglar_sigue') : tr('cli-1.ciber.arreglar_mano', { detalle: r[h.n]?.detalle ?? '' }))
    return
  }
  throw new Error(tr('cli-1.ciber.uso'))
}

async function main() {
  if (cmd === 'help' || cmd === '--help') return console.log(USAGE())
  if (!cmd || cmd.startsWith('--')) {
    if (!process.stdin.isTTY) return console.log(USAGE())
    return openAgent(undefined, resolve(flag('dir') ?? '.'))
  }
  if (cmd === 'open') return openAgent(positional[0], resolve(flag('dir') ?? '.'))
  if (cmd === 'doctor' || cmd === 'update') {
    const { actualizar, formatRevision, revisar } = await import('./doctor')
    if (cmd === 'update') return console.log(actualizar())
    const r = revisar()
    process.exitCode = r.some((x) => x.bien === false) ? 1 : 0
    return console.log(flag('json') ? JSON.stringify(r) : formatRevision(r))
  }
  if (cmd === 'studio' || cmd === 'crear') {
    // el Studio es local: libro, canvas, catálogo y «Descargar librería» corren en tu máquina
    const { spawn } = await import('node:child_process')
    const { PUZEL_ROOT } = await import('./paths')
    const pagina = cmd === 'crear' ? '/crear' : '/'
    console.log(tr('cli-1.abrir.studio', { pagina }))
    const child = spawn('pnpm', ['--filter', '@puzel/studio', 'dev', '--open', pagina], { cwd: PUZEL_ROOT, stdio: 'inherit', env: { ...process.env, PWD: PUZEL_ROOT } })
    return void (await new Promise((res) => child.on('exit', (code) => res((process.exitCode = code ?? 0)))))
  }
  if (cmd === 'ide') {
    // el IDE Puzel (fork liviano de VS Code) compilado con apps/ide/build.sh
    const { spawn } = await import('node:child_process')
    const { homedir } = await import('node:os')
    const bin = process.env.PUZEL_IDE ?? join(homedir(), 'puzel-ide-build', 'VSCode-linux-x64', 'bin', 'puzel-ide')
    if (!existsSync(bin)) throw new Error(tr('cli-1.ide.no_encontrado', { bin }))
    const target = resolve(positional[0] ?? flag('dir') ?? '.')
    spawn(bin, [target], { detached: true, stdio: 'ignore' }).unref()
    return console.log(tr('cli-1.abrir.ide', { dir: target }))
  }
  if (cmd === 'fit') {
    const { fit, formatFit } = await import('./fit')
    const level = flag('level')
    const agent = flag('agent') as 'claude' | 'opencode' | 'codex' | undefined
    return console.log(formatFit(fit(flag('dir') ?? '.', { agent, maxLevel: level ? (Number(level) as 0 | 1 | 2) : undefined })))
  }
  if (cmd === 'build-index') return void (await import('../scripts/build-index'))
  if (cmd === 'mcp') {
    const { serveHttp, serveStdio } = await import('./mcp')
    const http = flag('http')
    if (!http) return void (await serveStdio())
    const root = flag('root')
    if (!root) throw new Error(tr('cli-1.http.sin_root'))
    const allow = rest.flatMap((a, i) => (rest[i - 1] === '--allow-host' ? [a] : []))
    return void (await serveHttp(Number(http === 'true' ? 8787 : http), root, { allowHosts: allow }))
  }
  if (cmd === 'agents') {
    const out = resolve(flag('out') ?? '.')
    const files = agentFiles(mcpCommand())
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(out, p)), { recursive: true })
      writeFileSync(join(out, p), c)
    }
    return console.log(tr('cli-1.agents.escribi', { n: Object.keys(files).length, dir: out, lista: Object.keys(files).join('\n  ') }))
  }
  const pz = new Puzel()
  const dir = flag('dir')
  if (cmd === 'mapa' || cmd === 'map') return mapa(pz, resolve(dir ?? '.'), positional.join(' ') || undefined)
  switch (cmd) {
    case 'analizar':
    case 'analyze': {
      const target = resolve(positional[0] ?? dir ?? '.')
      const typecheck = flag('compilar') ? (await import('./fit')).runTypecheck : undefined
      if (flag('json')) return console.log(JSON.stringify(pz.analyze(target, { typecheck }), null, 2))
      return console.log(pz.analyzeText(target, { typecheck, all: !!flag('all') }))
    }
    case 'reglas':
      if (positional.length === 1 && positional[0] === 'mias') return void (await reglasMias(resolve(dir ?? '.')))
      if (flag('owasp')) return console.log((await import('./reglas')).tablaOwasp(dir ?? '.'))
      return console.log(await pz.reglasText(dir ?? '.', { request: positional.join(' ') || undefined, comprobar: !!flag('comprobar'), todas: !!flag('todas'), solo: flag('solo')?.split(',').map(Number) }))
    case 'ciber': {
      const d = resolve(dir ?? '.')
      const sub = positional[0]
      if (sub === 'atacar') return void (await ciberAtacar(d))
      if (sub === 'reglas') {
        const { fallasDe, formatResumenReglas, resumenReglas } = await import('./ciber/resumen-reglas')
        return console.log(formatResumenReglas(await resumenReglas(d), { fallas: fallasDe(d) }))
      }
      return void (await ciberOtros(d, sub))
    }
    case 'comparar': {
      const { comparar, escribirComparacion, formatComparacion } = await import('./comparar')
      const c = await comparar(dir ?? '.', positional.join(' ') || undefined)
      if (flag('json')) return console.log(JSON.stringify(c, null, 2))
      return console.log(`${formatComparacion(c)}\n\n${tr('cli-1.comparar.ver', { url: await escribirComparacion(dir ?? '.', c, !!flag('pantallas')) })}`)
    }
    case 'taller': {
      // lo lanza el Studio (página «Crear»): la primera línea dice dónde quedó y con qué llave
      const { servirTaller, Taller } = await import('./taller')
      const t = new Taller(dir, mcpCommand())
      const { url, llave } = await servirTaller(t)
      console.log(JSON.stringify({ url, llave }))
      const fin = () => {
        // pase lo que pase, no queda encendido
        setTimeout(() => process.exit(1), 8000).unref()
        void t.cerrarTodo().finally(() => process.exit(0))
      }
      process.on('SIGTERM', fin).on('SIGINT', fin)
      // si el Studio se cierra, se cierra su entrada: no queda nada andando solo
      process.stdin.resume().on('end', fin).on('error', fin)
      return
    }
    case 'dentro': {
      // lo usa la terminal de Puzel: «claude» escrito en la carpeta de una app llega aquí
      const { dentro } = await import('./dentro')
      const corte = process.argv.indexOf('--')
      process.exit(await dentro(positional[0] ?? '', dir ?? '.', corte < 0 ? [] : process.argv.slice(corte + 1), mcpCommand()))
    }
    case 'escritorio': {
      // lo lanza el programa de escritorio: las páginas ya armadas y el taller, cada uno con su llave
      const [{ servirTaller, Taller }, { servirStudio }, { existsSync: hay }] = await Promise.all([import('./taller'), import('./servidor-studio'), import('node:fs')])
      const dist = flag('studio') ?? process.env.PUZEL_STUDIO ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'apps', 'studio', 'dist')
      if (!hay(join(dist, 'index.html'))) return console.log(JSON.stringify({ error: tr('cli-1.escritorio.sin_paginas') }))
      process.env.PUZEL_ESCRITORIO = '1'
      const t = new Taller(dir, mcpCommand())
      const [taller, studio] = await Promise.all([servirTaller(t), servirStudio(dist)])
      console.log(JSON.stringify({ puzel: 1, taller: { url: taller.url, llave: taller.llave }, studio: { url: studio.url, llave: studio.llave }, carpeta: t.raiz, distro: process.env.WSL_DISTRO_NAME ?? '', nodo: process.execPath, bin: mcpCommand()[1] }))
      const fin = () => {
        // pase lo que pase, no queda encendido
        setTimeout(() => process.exit(1), 8000).unref()
        void t.cerrarTodo().finally(() => process.exit(0))
      }
      process.on('SIGTERM', fin).on('SIGINT', fin).on('SIGHUP', fin)
      process.stdin.resume().on('end', fin).on('error', fin)
      return
    }
    case 'partir': {
      // «Usar esta como base», la parte sin IA. Con --json (lo lanza el taller) va contando el avance, una línea por paso
      const { preparar } = await import('./partir')
      if (!positional[0] || !dir) throw new Error(tr('cli-1.partir.uso', { cmd: 'puzel partir usuario/repositorio --dir carpeta-nueva [--nombre "Mi tienda"]' }))
      const json = !!flag('json')
      const avisa = (t: string) => console.log(json ? JSON.stringify({ ahora: t }) : t)
      try {
        const r = await preparar(positional[0], dir, { nombre: flag('nombre') ?? positional[0].split('/')[1] ?? 'Mi app', avisa, ...(flag('tipo') ? { tipo: flag('tipo') as never } : {}), ...(flag('pista') ? { pista: flag('pista') } : {}), idioma: flag('espanol') ? 'es' as const : 'suyo' as const, ...(flag('carpeta') ? { carpeta: flag('carpeta') } : {}) })
        return console.log(json ? JSON.stringify({ listo: r }) : tr('cli-1.partir.listo', { paginas: r.paginas, porConectar: r.porConectar, textos: r.textos, traducir: r.traducir ? tr('cli-1.partir.por_traducir') : '' }))
      } catch (e) {
        if (!json) throw e
        console.log(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }))
        process.exitCode = 1
        return
      }
    }
    case 'infra': {
      const target = resolve(positional[0] ?? dir ?? '.')
      const agent = flag('mcp') as 'claude' | 'opencode' | 'codex' | 'true' | undefined
      if (flag('guia')) {
        const { loadInfraData, recommend, writeGuias } = await import('./infra')
        const data = loadInfraData()
        const { files, saltadas } = writeGuias(target, data, recommend(target, data), Number(flag('opcion') ?? 1))
        if (saltadas.length) console.log(`${tr('cli-1.infra.sin_guia')}\n${saltadas.map((x) => `  ${x}`).join('\n')}\n`)
        return console.log(
          files.length
            ? tr('cli-1.infra.tareas', { n: files.length, lista: files.map((f) => `  ${f}`).join('\n') })
            : tr('cli-1.infra.todas_mcp'),
        )
      }
      if (!agent && !flag('json')) return console.log(pz.infraText(target))
      const { loadInfraData, mcpSetup, recommend, writeMcp } = await import('./infra')
      const data = loadInfraData()
      const res = recommend(target, data)
      if (flag('json')) return console.log(JSON.stringify({ proyecto: { ...res.project, traits: [...res.project.traits] }, opciones: res.picks }, null, 2))
      if (!['claude', 'opencode', 'codex'].includes(agent!)) throw new Error(tr('cli-1.infra.indica_agente'))
      const pick = res.picks[Number(flag('opcion') ?? 1) - 1] ?? res.picks[0]
      if (!pick?.mcp.length) return console.log(tr('cli-1.infra.sin_mcp'))
      const setup = mcpSetup(pick.mcp, data, agent as 'claude' | 'opencode' | 'codex')
      console.log(`${tr('cli-1.infra.mcp_para', { nombre: pick.arquetipo.nombre })}\n\n${setup.lines.join('\n')}`)
      if (flag('write')) {
        const file = writeMcp(target, agent as 'claude' | 'opencode' | 'codex', setup)
        console.log(file ? tr('cli-1.infra.agregados', { archivo: file }) : tr('cli-1.infra.codex'))
      }
      return
    }
    case 'scan':
      return console.log(pz.scanText(positional[0] ?? dir ?? '.'))
    case 'plan':
      return console.log(flag('add') ? await pz.planAndAddText(positional.join(' '), dir ?? '.', { install: !flag('no-install') }) : pz.planText(positional.join(' '), dir ?? '.'))
    case 'find':
      return console.log(pz.findText(positional.join(' '), { dir: dir ?? '.', category: flag('category'), limit: flag('limit') ? Number(flag('limit')) : undefined, allowRestricted: !!flag('allow-restricted') }))
    case 'show':
      return console.log(pz.showText(positional[0] ?? ''))
    case 'base':
      return console.log(pz.baseText(positional.join(' '), dir))
    case 'credits':
      return console.log(pz.creditsText(dir ?? '.', { write: !flag('print') }))
    case 'add':
      return console.log(await pz.addText(positional, dir ?? '.', { write: !flag('dry-run'), allowRestricted: !!flag('allow-restricted'), install: !flag('no-install') }))
    default:
      console.error(`${tr('cli-1.desconocido', { cmd })}\n\n${USAGE()}`)
      process.exitCode = 2
  }
}

main().catch((e: unknown) => {
  console.error(`✖ ${e instanceof Error ? e.message : String(e)}`)
  process.exitCode = 1
})
