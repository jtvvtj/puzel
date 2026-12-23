/**
 * El asistente que escribe la app en «Crear» corre encerrado (comprobar/encierro-agente.sh): ve la carpeta de la app,
 * Node, Puzel y su propio programa; nada más de la persona. De sus claves recibe solo la del servicio que eligió.
 * Su red es propia: sale a internet solo por https (salida-red.ts), nunca a este computador ni a la red local. Con
 * `solo`, además, únicamente a esos servidores; `alCortar` avisa de cada pedido a otro.
 *
 * Con `cuidado` (la app puede leer el correo de la persona, o ya lo leyó) no recibe ninguna clave: habla con su modelo
 * por el filtro de salida-modelo.ts, y cada otro sitio se le pregunta al puente.
 */
import { spawnSync } from 'node:child_process'
import { accessSync, constants, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { carpetaDeNode, puedeEncerrar } from './comprobar/arnes'
import type { AgentName } from './open'
import { PUZEL_ROOT } from './paths'
import { SIN_COMPLEMENTOS } from './ciber/red-modelo'
import { atenderCorte, leyoCorreo } from './correo-leido'
import { cuidarGit } from './git-encierro'
import { abrirModelo, catalogoAlFiltro, DIRECCION_MODELO, type Credencial, type OpcionesModelo } from './salida-modelo'
import { abrirSalida, type OpcionesSalida } from './salida-red'
import { clavesCodex, configCodex, entradaCodex, programaCodex } from './codex'
import { esLocal, type IaPreparada } from './ia-local'
import { t as tr } from './idioma'

const RECURSOS = join(import.meta.dirname, '..', 'comprobar')
export const noAisla = () => tr('motor-barrido.encierro.no_aisla')
export const claudeVencida = () => tr('motor-barrido.encierro.claude_vencida')

/** PUZEL_SIN_ENCIERRO=1 es la única forma de correrlo sin aislar, y la elige quien abre el Studio. */
export const sePuedeAislar = () => puedeEncerrar() || !!process.env.PUZEL_SIN_ENCIERRO

const leerJson = (f: string): any => {
  try {
    return JSON.parse(readFileSync(f, 'utf8'))
  } catch {
    return null
  }
}
/** Archivos y variables con la clave del servicio elegido, y ninguna otra. */
export function credencial(agente: AgentName, modelo: string, env: NodeJS.ProcessEnv = process.env): { archivos: Record<string, string>; env: Record<string, string> } {
  if (agente === 'claude') {
    if (env.ANTHROPIC_API_KEY) return { archivos: {}, env: { ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY } }
    if (env.CLAUDE_CODE_OAUTH_TOKEN) return { archivos: {}, env: { CLAUDE_CODE_OAUTH_TOKEN: env.CLAUDE_CODE_OAUTH_TOKEN } }
    // solo el pase de corta duración: el que sirve para renovar la sesión se queda fuera
    const o = leerJson(join(env.CLAUDE_CONFIG_DIR ?? join(env.HOME ?? homedir(), '.claude'), '.credentials.json'))?.claudeAiOauth
    if (typeof o?.accessToken !== 'string' || (o.expiresAt && Number(o.expiresAt) < Date.now() + 10 * 60_000)) throw new Error(claudeVencida())
    return { archivos: {}, env: { CLAUDE_CODE_OAUTH_TOKEN: o.accessToken } }
  }
  const todas = leerJson(join(env.XDG_DATA_HOME ?? join(env.HOME ?? homedir(), '.local', 'share'), 'opencode', 'auth.json'))
  // en la terminal la persona cambia de modelo sin salir: van las de OpenCode, y las de otros servicios no
  if (!modelo) {
    const suyas = Object.fromEntries(Object.entries(todas ?? {}).filter(([k]) => /^opencode(-go)?$/.test(k)))
    return { archivos: {}, env: { ...(Object.keys(suyas).length ? { OPENCODE_AUTH_CONTENT: JSON.stringify(suyas) } : {}), ...(env.OPENCODE_API_KEY ? { OPENCODE_API_KEY: env.OPENCODE_API_KEY } : {}) } }
  }
  const servicio = modelo.split('/')[0]!
  const una = todas?.[servicio]
  return {
    archivos: una ? { '.local/share/opencode/auth.json': JSON.stringify({ [servicio]: una }) } : {},
    env: env.OPENCODE_API_KEY ? { OPENCODE_API_KEY: env.OPENCODE_API_KEY } : {},
  }
}

/**
 * La lista de modelos que OpenCode ya bajó en este computador, solo la parte de sus propios servicios. Su carpeta
 * prestada parte vacía: sin esto la baja de nuevo cada vez y, si esa bajada falla, no conoce los modelos más nuevos que
 * él y se cae con un error que no dice nada. Con su fecha original: si ya está vieja, OpenCode intenta renovarla.
 */
export function catalogo(modelo: string, env: NodeJS.ProcessEnv = process.env, elegido = modelo): { texto: string; fecha: Date } | null {
  const f = join(env.XDG_CACHE_HOME || join(env.HOME ?? homedir(), '.cache'), 'opencode', 'models.json')
  const todos = leerJson(f)
  if (!todos || typeof todos !== 'object') return null
  const servicio = modelo.split('/')[0]
  const [suyo, ...resto] = elegido.split('/')
  // si no trae el modelo elegido no sirve: que baje la de hoy
  if (elegido && !todos[suyo!]?.models?.[resto.join('/')]) return null
  const suyos = Object.fromEntries(Object.entries(todos).filter(([k]) => (modelo ? k === servicio : /^opencode(-go)?$/.test(k))))
  return Object.keys(suyos).length ? { texto: JSON.stringify(suyos), fecha: statSync(f).mtime } : null
}
const CATALOGO = '.cache/opencode/models.json'
/** Lo que recibe el programa en vez de la clave, y la clave de verdad para el filtro. La de verdad se lee cada vez: pudo renovarse. */
function prestada(agente: AgentName, modelo: string, pase: string): { env: Record<string, string>; archivos: Record<string, string>; credencial: Credencial; publico?: boolean } {
  if (agente === 'codex') {
    return {
      env: {},
      archivos: {},
      credencial: async () => {
        const e = await entradaCodex()
        return { authorization: `Bearer ${e.accessToken}`, 'chatgpt-account-id': e.chatgptAccountId }
      },
    }
  }
  if (agente === 'claude') {
    let ultima = credencial('claude', modelo).env
    const conClave = 'ANTHROPIC_API_KEY' in ultima
    return {
      // sin los conectores de la cuenta de Claude, que corren en sus servidores
      env: { [conClave ? 'ANTHROPIC_AUTH_TOKEN' : 'CLAUDE_CODE_OAUTH_TOKEN']: pase, ANTHROPIC_BASE_URL: DIRECCION_MODELO, ENABLE_CLAUDEAI_MCP_SERVERS: 'false' },
      // antes de abrir una página le pregunta a api.anthropic.com si es de fiar, y ahí ya no llega: aquí decide la persona
      archivos: { '.claude/settings.json': JSON.stringify({ skipWebFetchPreflight: true }) },
      credencial: () => {
        try {
          ultima = credencial('claude', modelo).env
        } catch {} // por vencer: sirve hasta que el servidor diga que no
        return ultima.ANTHROPIC_API_KEY ? { 'x-api-key': ultima.ANTHROPIC_API_KEY } : { authorization: `Bearer ${ultima.CLAUDE_CODE_OAUTH_TOKEN}` }
      },
    }
  }
  const claves = (): Record<string, string | undefined> => {
    const { OPENCODE_AUTH_CONTENT: x, OPENCODE_API_KEY: comun } = credencial('opencode', '').env
    const suyas = JSON.parse(x ?? '{}') as Record<string, { key?: string } | undefined>
    return { 'opencode-go': suyas['opencode-go']?.key ?? comun, opencode: suyas.opencode?.key ?? comun }
  }
  const hay = claves()
  return {
    env: { OPENCODE_AUTH_CONTENT: JSON.stringify(Object.fromEntries(Object.keys(hay).filter((k) => hay[k]).map((k) => [k, { type: 'api', key: pase }]))), OPENCODE_DISABLE_LSP_DOWNLOAD: '1' },
    archivos: SIN_COMPLEMENTOS,
    // sin cuenta, OpenCode usa los modelos gratis con la palabra «public»
    publico: !hay.opencode,
    credencial: ({ usado, go }) => {
      const k = go ? claves()['opencode-go'] : (claves().opencode ?? 'public')
      if (!k) throw new Error('falta la sesión de OpenCode Go')
      return { [usado]: usado === 'authorization' ? `Bearer ${k}` : k }
    },
  }
}

/** Los textos secretos que hay en lo que se presta, para poder quitarlos de un mensaje de error. */
function secretosDe(cred: ReturnType<typeof credencial>): string[] {
  const r: string[] = []
  const ver = (x: unknown) => {
    if (typeof x === 'string') r.push(x)
    else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => k !== 'type' && ver(v))
  }
  for (const t of [...Object.values(cred.archivos), ...Object.values(cred.env)]) {
    try {
      ver(JSON.parse(t))
    } catch {
      ver(t)
    }
  }
  return r.filter((x) => x.length >= 6)
}

function programa(nombre: string, path = process.env.PATH ?? ''): string {
  for (const d of path.split(delimiter)) {
    const f = join(d, nombre)
    try {
      accessSync(f, constants.X_OK)
      if (statSync(f).isFile()) return realpathSync(f)
    } catch {}
  }
  throw new Error(tr('motor-barrido.encierro.sin_programa', { nombre }))
}

/** Primer argumento para Codex: un solo pedido, sin conversación (comprobar/codex-una-vez.mjs). */
export const UNA_VEZ = 'una-vez'
/** Carpetas prestadas en uso: si el Studio se cierra a mitad de camino, la clave no queda en el disco. */
const casas = new Set<string>()
process.on('exit', () => casas.forEach((c) => rmSync(c, { recursive: true, force: true })))

export interface Encerrado {
  /** su carpeta personal prestada, vista desde afuera */
  casa?: string
  /** las claves que se le prestaron, para no mostrarlas nunca en un mensaje */
  claves?: string[]
  cmd: string
  args: string[]
  env: Record<string, string>
  /** con una IA de este computador: la configuración de OpenCode que hay que sumar a la propia (ver `configDe`) */
  config?: Record<string, unknown>
  /** borra la carpeta personal prestada (con la clave) */
  limpiar: () => void
}
/** La configuración de OpenCode de quien lo lanza, más la que pide el encierro. */
export const configDe = (e: Encerrado, suya: Record<string, unknown>) => JSON.stringify({ ...suya, ...e.config })
/** Una sesión que puede leer el correo de la persona, o cuya app ya lo leyó (puente-servicios.ts la arma). */
export interface Cuidado {
  vigila: NonNullable<OpcionesSalida['vigila']>
  env: Record<string, string>
  /** la clave inventada que se le da al programa */
  pase: string
  prueba?: OpcionesModelo['prueba']
}
export async function encerrarAgente(dir: string, agente: AgentName, modelo: string, args: string[], o: { terminal?: boolean; /** la carpeta, sin poder escribir en ella */ soloLeer?: boolean; local?: IaPreparada; /** partes de la carpeta en las que no puede escribir (rutas desde ella; las que no existan se saltan) */ noTocar?: string[]; elegido?: string; archivos?: Record<string, string>; conserva?: { de: string; en: string }; enRed?: (carpeta: string) => Promise<() => void>; solo?: string[]; alCortar?: (servidor: string) => void; /** de qué app es: si alguien lee el correo en ella, se corta lo abierto */ app?: { raiz: string; id: string }; cuidado?: Cuidado | null } = {}): Promise<Encerrado> {
  if (!puedeEncerrar()) throw new Error(noAisla())
  // una IA de este computador no lleva claves de nadie y su única puerta es la del filtro; sin eso no se lanza
  const local = o.local
  if (!local && (esLocal(modelo) || esLocal(o.elegido ?? ''))) throw new Error(tr('ia-local.falla.desactivada'))
  const solo = local ? local.solo : o.solo
  // la sesión de Codex no va en archivos ni variables: se le entrega por su entrada (codex.ts)
  const codex = agente === 'codex' ? programaCodex() : null
  if (agente === 'codex' && !codex) throw new Error(tr('motor-barrido.encierro.sin_programa', { nombre: 'codex' }))
  // con una IA de este computador no hay clave que cuidar ni filtro que poner: a ella se llega por su propia puerta
  const presta = o.cuidado && !local ? prestada(agente, modelo, o.cuidado.pase) : null
  const cred = codex ? { archivos: { '.codex/config.toml': configCodex(dir, !!presta) }, env: { CODEX_HOME: '/tmp/casa/.codex' } } : local ? { archivos: {}, env: {} } : (presta ?? credencial(agente, modelo))
  const exe = codex?.exe ?? programa(agente)
  const nodo = carpetaDeNode(dirname(dirname(realpathSync(process.execPath))))
  const navegadores = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache', 'ms-playwright')
  // de Puzel, solo lo que Puzel lee: ni el historial de git ni otras carpetas
  const prestado = [...['node_modules', 'packages', 'data', 'package.json', 'pnpm-workspace.yaml', 'tsconfig.base.json'].map((f) => join(PUZEL_ROOT, f)), nodo, codex?.carpeta ?? exe, navegadores].filter((f) => existsSync(f) && !f.startsWith('/usr'))
  const casa = mkdtempSync(join(tmpdir(), 'puzel-casa-'))
  casas.add(casa)
  // la caché de npm la comparten los demás asistentes: a uno con la red cerrada le serviría para dejarles algo
  // (o a uno que lee el correo, para anotar ahí lo que leyó)
  const cache = solo || o.cuidado ? join(casa, '.npm') : join(homedir(), '.cache', 'puzel', 'npm')
  mkdirSync(cache, { recursive: true })
  const de = o.app
  // sin cuidado sale como siempre, salvo que la app haya leído el correo después de abrirse: ahí queda sin salida, tampoco a
  // su modelo, hasta que se abra de nuevo (ya con el filtro)
  const vigila = o.cuidado?.vigila ?? (de ? async () => (leyoCorreo(de.raiz, de.id) ? ('no' as const) : ('libre' as const)) : undefined)
  const red = await abrirSalida({ solo, alCortar: o.alCortar, vigila })
  let cerrarModelo = () => {}
  let olvidarCorte = () => {}
  // otros sockets en su carpeta de red (el puente de servicios): adentro se ven en /tmp/red
  const extras: (() => void)[] = []
  let git: ReturnType<typeof cuidarGit> | null = null
  const limpiar = () => {
    // cada paso por su cuenta: que uno falle no deja sin hacer los demás
    for (const paso of [() => git?.soltar(), ...extras, () => cerrarModelo(), () => olvidarCorte(), () => red.cerrar(), () => (rmSync(casa, { recursive: true, force: true }), casas.delete(casa))])
      try {
        paso()
      } catch {}
  }
  try {
    if (!o.soloLeer) git = cuidarGit(dir)
    if (de) olvidarCorte = await atenderCorte(de.raiz, de.id, red.cortarLibres)
    if (o.cuidado && presta) cerrarModelo = await abrirModelo(red.carpeta, { programa: agente, pase: o.cuidado.pase, credencial: presta.credencial, publico: presta.publico, prueba: o.cuidado.prueba })
    for (const f of [o.enRed, local?.enRed]) if (f) extras.push(await f(red.carpeta))
    for (const [f, t] of Object.entries({ ...cred.archivos, ...local?.archivos, ...o.archivos })) {
      mkdirSync(dirname(join(casa, f)), { recursive: true })
      writeFileSync(join(casa, f), presta && f === CATALOGO ? catalogoAlFiltro(t) : t, { mode: 0o600 })
    }
    const lista = agente === 'opencode' && !local && !o.archivos?.[CATALOGO] ? catalogo(modelo, process.env, o.elegido ?? modelo) : null
    if (lista && presta) lista.texto = catalogoAlFiltro(lista.texto)
    // con la lista puesta no pide otra; sin ella la pide al filtro, que le cambia las direcciones
    if (presta && agente === 'opencode') presta.env = { ...presta.env, ...(lista ? { OPENCODE_DISABLE_MODELS_FETCH: '1' } : { OPENCODE_MODELS_URL: `${DIRECCION_MODELO}/catalogo` }) }
    if (lista) {
      mkdirSync(dirname(join(casa, CATALOGO)), { recursive: true })
      writeFileSync(join(casa, CATALOGO), lista.texto)
      utimesSync(join(casa, CATALOGO), lista.fecha, lista.fecha)
    }
  } catch (e) {
    limpiar()
    throw e
  }
  const pasa = Object.fromEntries(Object.entries(process.env).filter((x): x is [string, string] => x[1] !== undefined && /^(LANG|LC_\w+|TZ)$/.test(x[0])))
  return {
    cmd: 'unshare',
    args: ['-Urmpin', '--fork', '--kill-child', '--mount-proc', join(RECURSOS, 'encierro-agente.sh'), dir, casa, cache, red.carpeta, String(process.getuid!()), String(process.getgid!()), ...prestado, '--', join(nodo, 'bin', 'node'), join(RECURSOS, 'salida.mjs'), ...(local ? [join(nodo, 'bin', 'node'), ...local.antes] : []), ...(codex && args[0] === UNA_VEZ ? [join(nodo, 'bin', 'node'), join(RECURSOS, 'codex-una-vez.mjs'), exe, ...args.slice(1)] : [exe, ...args])],
    env: {
      ...pasa,
      PATH: `${join(nodo, 'bin')}:${codex && codex.carpeta !== codex.exe ? `${join(codex.carpeta, 'codex-path')}:` : ''}/usr/local/bin:/usr/bin:/bin`,
      HOME: '/tmp/casa',
      PUZEL_CASA_REAL: homedir(),
      ...(o.soloLeer ? { PUZEL_SOLO_LEER: '1' } : {}),
      ...(git?.gits.length ? { PUZEL_GITS: git.gits.join('\n') } : {}),
      ...(o.noTocar?.length ? { PUZEL_NO_TOCAR: o.noTocar.join('\n') } : {}),
      ...(o.conserva ? { PUZEL_CONSERVA: o.conserva.de, PUZEL_CONSERVA_EN: o.conserva.en } : {}),
      ...(o.terminal ? { TERM: 'xterm-256color', COLORTERM: 'truecolor', TERM_PROGRAM: 'Puzel', LANG: process.env.LANG ?? 'C.UTF-8' } : { TERM: 'dumb' }),
      npm_config_cache: '/tmp/npm',
      npm_config_update_notifier: 'false',
      PLAYWRIGHT_BROWSERS_PATH: navegadores,
      OPENCODE_DISABLE_AUTOUPDATE: '1',
      DISABLE_AUTOUPDATER: '1',
      ...cred.env,
      ...local?.env,
      ...presta?.env,
      ...o.cuidado?.env,
    },
    ...(local ? { config: local.config } : {}),
    casa,
    claves: codex ? clavesCodex() : secretosDe(presta ? credencial(agente, modelo) : cred),
    limpiar,
  }
}

/** Sin encierro (solo con PUZEL_SIN_ENCIERRO=1): al menos con sus propios procesos, si se puede. */
export function sinEncerrar(agente: AgentName, args: string[], env: Record<string, string>): Encerrado {
  const u = ['--map-current-user', '-pf', '--kill-child', '--mount-proc']
  const propio = spawnSync('unshare', [...u, 'true'], { stdio: 'ignore' }).status === 0
  const [cmd, ...resto] = agente === 'codex' && args[0] === UNA_VEZ ? [process.execPath, join(RECURSOS, 'codex-una-vez.mjs'), programaCodex()?.exe ?? 'codex', ...args.slice(1)] : [agente, ...args]
  return { cmd: propio ? 'unshare' : cmd!, args: propio ? [...u, cmd!, ...resto] : resto, env, ...(agente === 'codex' ? { claves: clavesCodex() } : {}), limpiar: () => {} }
}
