/**
 * El proceso que tiene las terminales. Vive aparte de las ventanas: por eso una terminal se puede sacar de Puzel, devolver
 * o esconder sin que se corte lo que corre. Guarda lo que hay en pantalla (xterm sin dibujar) para pintarla igual en otra.
 */
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { release } from 'node:os'
import { join } from 'node:path'
import serializar from '@xterm/addon-serialize'
import headless from '@xterm/headless'
import { spawn, type IPty } from 'node-pty'
import type { AlProceso, DelProceso, Que } from '../../studio/src/escritorio/protocolo'
import { Seguidor } from './estado'
import { enWsl } from './rutas'

const { Terminal } = headless
const { SerializeAddon } = serializar
const ES_WINDOWS = process.platform === 'win32'
/** En Mac la terminal se abre dentro de la máquina Linux de Puzel, con las mismas marcas que en Windows y Linux. */
const EN_MAQUINA = 'export TERM=xterm-256color COLORTERM=truecolor TERM_PROGRAM=Puzel PUZEL_RAIZ="$3" PUZEL_NODO="$4" PUZEL_BIN="$5"; cd "$2" 2> /dev/null || cd; exec bash --rcfile <(printf "%s" "$1") -i'
const HISTORIAL = 10_000
/** Sin leer por la ventana más que esto, se frena el programa: un texto gigante no llena la memoria. */
const FRENO = 400_000
type Puerto = Electron.MessagePortMain
interface T {
  id: string
  pty: IPty
  term: InstanceType<typeof Terminal>
  foto: InstanceType<typeof SerializeAddon>
  sigue: Seguidor
  ventana: Puerto | null
  sinLeer: number
  frenada: boolean
  junta: string
  /** la ventana nueva todavía no recibe la foto: lo que sale espera, para no perder ni repetir nada */
  enFoto: boolean
  reloj: NodeJS.Timeout | null
  ultima: number
  /** comandos que esperan a que la terminal esté lista para escribir */
  lista: boolean
  luego: string[]
}
const todas = new Map<string, T>()
const puertos = new Set<Puerto>()
let guardada: T | null = null
let config = { carpeta: '', distro: '', raiz: '', nodo: '', bin: '', rc: join(process.resourcesPath ?? '', 'puzel.bashrc'), lima: '' }

const di = (p: Puerto | null, m: DelProceso) => p?.postMessage(m)
const estados = () => {
  const lista = [...todas.values()].map((x) => x.sigue.e)
  for (const p of puertos) di(p, { t: 'estados', lista })
}

function nace(tipo: 'bash' | 'windows', carpeta: string, cols: number, filas: number): T {
  const id = randomBytes(6).toString('hex')
  const env = { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor', TERM_PROGRAM: 'Puzel', WSLENV: `${process.env.WSLENV ? `${process.env.WSLENV}:` : ''}TERM:COLORTERM:TERM_PROGRAM:PUZEL_RAIZ:PUZEL_NODO:PUZEL_BIN`, PUZEL_RAIZ: config.raiz, PUZEL_NODO: config.nodo, PUZEL_BIN: config.bin } as Record<string, string>
  delete env.ELECTRON_RUN_AS_NODE
  // la versión nueva de Microsoft (viene con node-pty, MIT): con textos enormes es 18 veces más rápida que la de Windows
  const op = { name: 'xterm-256color', cols, rows: filas, env, ...(ES_WINDOWS ? { useConptyDll: true } : {}) }
  const pty =
    tipo === 'windows'
      ? spawn('powershell.exe', ['-NoLogo'], { ...op, cwd: carpeta.startsWith('/') ? process.env.USERPROFILE : carpeta || process.env.USERPROFILE })
      : ES_WINDOWS
        ? spawn('wsl.exe', [...(config.distro ? ['-d', config.distro] : []), '--cd', carpeta || '~', '--exec', 'bash', '--rcfile', enWsl(config.rc), '-i'], op)
        : config.lima
          ? spawn(config.lima, ['shell', '--workdir', '/', 'puzel', 'bash', '-c', EN_MAQUINA, 'puzel', readFileSync(config.rc, 'utf8'), carpeta, config.raiz, config.nodo, config.bin], op)
          : spawn('bash', ['--rcfile', config.rc, '-i'], { ...op, cwd: carpeta || process.env.HOME })
  const term = new Terminal({ cols, rows: filas, scrollback: HISTORIAL, allowProposedApi: true, ...(ES_WINDOWS ? { windowsPty: { backend: 'conpty' as const, buildNumber: Number(release().split('.')[2]) } } : {}) })
  const foto = new SerializeAddon()
  term.loadAddon(foto as never)
  const x: T = { id, pty, term, foto, sigue: new Seguidor(id, carpeta), ventana: null, sinLeer: 0, frenada: false, junta: '', enFoto: false, reloj: null, ultima: 0, lista: tipo === 'windows', luego: [] }
  term.parser.registerOscHandler(633, (d) => {
    if (d.startsWith('E;')) x.sigue.empieza(d.slice(2)) && estados()
    else if (d === 'A') {
      x.sigue.termina(!!x.ventana) && estados()
      if (!x.lista) {
        x.lista = true
        // el cursor sale justo después de esta marca
        setTimeout(() => x.luego.splice(0).forEach((c) => pty.write(c)), 15)
      }
    }
    return true
  })
  term.onTitleChange((t) => x.sigue.tituloNuevo(t, !!x.ventana) && estados())
  pty.onData((d) => {
    term.write(d)
    if (!x.ventana) return
    x.junta += d
    x.sinLeer += d.length
    if (x.sinLeer > FRENO && !x.frenada) (x.frenada = true), pty.pause()
    // lo primero sale de inmediato (la tecla que acabas de apretar); lo que viene pegado se junta
    const ya = performance.now()
    if (ya - x.ultima > 6 && !x.reloj) manda(x)
    else x.reloj ??= setTimeout(() => manda(x), 6)
  })
  pty.onExit(({ exitCode }) => {
    if (x.reloj) clearTimeout(x.reloj)
    if (x.junta) manda(x)
    todas.delete(id)
    if (guardada === x) guardada = null
    for (const p of puertos) di(p, { t: 'fin', id, codigo: exitCode })
    term.dispose()
    estados()
  })
  return x
}
function manda(x: T) {
  if (x.reloj) clearTimeout(x.reloj)
  x.reloj = null
  if (x.enFoto) return
  x.ultima = performance.now()
  const d = x.junta
  x.junta = ''
  if (d) di(x.ventana, { t: 'datos', id: x.id, d })
}
/** Siempre hay una terminal ya abierta y esperando: la que pidas aparece al instante. */
function guarda(cols = 100, filas = 28) {
  if (!guardada) guardada = nace('bash', config.carpeta, cols, filas)
}
const COMANDO: Record<Exclude<Que, 'vacia' | 'windows'>, string> = { claude: 'claude', opencode: 'opencode', codex: 'codex', seguir: 'claude --resume' }
function abrir(m: Extract<AlProceso, { t: 'abrir' }>): string {
  const carpeta = m.carpeta ?? config.carpeta
  let x: T
  if (m.que !== 'windows' && guardada && guardada.sigue.e.carpeta === carpeta) {
    x = guardada
    guardada = null
    if (x.term.cols !== m.cols || x.term.rows !== m.filas) (x.pty.resize(m.cols, m.filas), x.term.resize(m.cols, m.filas))
  } else x = nace(m.que === 'windows' ? 'windows' : 'bash', carpeta, m.cols, m.filas)
  todas.set(x.id, x)
  if (m.que !== 'vacia' && m.que !== 'windows') {
    // el id de una conversación solo tiene letras, números y guiones: nunca llega otra cosa a la terminal
    // «command» se salta el encierro que pone puzel.bashrc: quien usa Puzel eligió el modo libre (que la IA vea todo)
    const c = `${m.libre ? 'command ' : ''}${COMANDO[m.que]}${m.conversacion && /^[\w-]{1,80}$/.test(m.conversacion) ? ` ${m.conversacion}` : ''}\r`
    if (x.lista) x.pty.write(c)
    else x.luego.push(c)
  }
  setTimeout(() => guarda(m.cols, m.filas), 400)
  return x.id
}
const num = (n: unknown, min: number, max: number) => Math.max(min, Math.min(max, Math.floor(Number(n) || min)))
function atiende(p: Puerto, m: AlProceso) {
  if (m.t === 'abrir') {
    try {
      di(p, { t: 'abierta', pide: m.pide, id: abrir({ ...m, cols: num(m.cols, 20, 500), filas: num(m.filas, 5, 300) }) })
      estados()
    } catch (e) {
      di(p, { t: 'fallo', pide: m.pide, error: e instanceof Error ? e.message : String(e) })
    }
    return
  }
  if (m.t === 'lista') return estados()
  if (m.t === 'carpeta') {
    // solo el nombre de una app de la carpeta Puzel, nunca una ruta cualquiera
    const c = m.id && /^[a-z0-9][a-z0-9-]{0,60}$/.test(m.id) && config.raiz ? `${config.raiz}/${m.id}` : ''
    if (c === config.carpeta) return
    config.carpeta = c
    if (guardada) (guardada.pty.kill(), (guardada = null))
    return guarda()
  }
  const x = todas.get(m.id)
  if (!x) return
  if (m.t === 'ver') {
    if (x.reloj) clearTimeout(x.reloj)
    x.reloj = null
    x.junta = ''
    x.sinLeer = 0
    if (x.frenada) (x.frenada = false), x.pty.resume()
    const cols = m.cols ? num(m.cols, 20, 500) : x.term.cols
    const filas = m.filas ? num(m.filas, 5, 300) : x.term.rows
    // lo que falte por dibujar entra primero en la foto; desde ahí, lo nuevo va a esta ventana
    x.ventana = p
    x.enFoto = true
    x.term.write('', () => {
      if (x.ventana !== p) return
      di(p, { t: 'foto', id: x.id, d: x.foto.serialize({ scrollback: HISTORIAL }), cols: x.term.cols, filas: x.term.rows })
      x.enFoto = false
      manda(x)
      if (cols !== x.term.cols || filas !== x.term.rows) (x.pty.resize(cols, filas), x.term.resize(cols, filas))
      if (x.sigue.mirada()) estados()
    })
  } else if (m.t === 'dejar') {
    if (x.ventana === p) (x.ventana = null), (x.enFoto = false)
  } else if (m.t === 'escribir') x.pty.write(m.d)
  else if (m.t === 'tamano') {
    const [c, f] = [num(m.cols, 20, 500), num(m.filas, 5, 300)]
    if (c !== x.term.cols || f !== x.term.rows) (x.pty.resize(c, f), x.term.resize(c, f))
  } else if (m.t === 'leido') {
    x.sinLeer = Math.max(0, x.sinLeer - m.n)
    if (x.frenada && x.sinLeer < FRENO / 4) (x.frenada = false), x.pty.resume()
  } else if (m.t === 'cerrar') x.pty.kill()
}
process.parentPort.on('message', (e) => {
  const m = e.data as { t: 'config'; carpeta?: string; distro?: string; raiz?: string; nodo?: string; bin?: string; rc?: string; lima?: string } | { t: 'ventana' } | { t: 'cuantas' } | { t: 'fin' }
  if (m.t === 'config') {
    const antes = config
    config = { ...config, ...m }
    // la que esperaba no conoce lo nuevo
    if (guardada && (guardada.sigue.e.carpeta !== config.carpeta || antes.bin !== config.bin)) (guardada.pty.kill(), (guardada = null))
    guarda()
  } else if (m.t === 'ventana') {
    const p = e.ports[0]!
    puertos.add(p)
    p.on('message', (x) => atiende(p, x.data as AlProceso))
    p.on('close', () => {
      puertos.delete(p)
      for (const x of todas.values()) if (x.ventana === p) x.ventana = null
    })
    p.start()
  } else if (m.t === 'cuantas') process.parentPort.postMessage({ t: 'cuantas', ocupadas: [...todas.values()].filter((x) => x.sigue.e.programa !== '').map((x) => x.sigue.e.titulo) })
  else if (m.t === 'fin') {
    for (const x of [...todas.values(), ...(guardada ? [guardada] : [])]) x.pty.kill()
    setTimeout(() => process.exit(0), 150)
  }
})
