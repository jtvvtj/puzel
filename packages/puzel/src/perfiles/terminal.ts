/**
 * Reglas de programas de terminal (docs/reglas/terminal.md, sus 10 primeras). El programa se usa desde afuera, como lo
 * haría un script o un agente de IA: sin terminal (tuberías) y con una terminal falsa (`script`), siempre encerrado,
 * sin red, con una carpeta personal nueva y tiempo máximo. Se mira el código de salida, stdout, stderr y el tiempo.
 */
import type { Salida } from './herramientas'
import type { ReglaPerfil } from './tipos'

const CLIG = 'https://clig.dev/'
export const META_TER: Record<string, { regla: string; porque: string; enlace: string }> = {
  'TER-01': { regla: '«--help» y «-h» muestran la ayuda y terminan bien', porque: 'Es lo primero que alguien escribe; si falla, el programa no existe para esa persona.', enlace: `${CLIG}#help` },
  'TER-06': { regla: '«--version» dice la versión y termina bien', porque: 'Es lo primero que se pide cuando alguien avisa de una falla.', enlace: 'https://www.gnu.org/prep/standards/html_node/_002d_002dversion.html' },
  'TER-07': { regla: 'Una opción mal escrita se rechaza (no se ignora)', porque: 'Si «--dry-run» mal escrito se ignora, el programa hace el cambio de verdad.', enlace: `${CLIG}#arguments-and-flags` },
  'TER-08': { regla: 'Si funciona termina con 0, y si falla con otro número', porque: 'Los scripts, la revisión automática y los agentes de IA deciden solo con ese número.', enlace: `${CLIG}#the-basics` },
  'TER-10': { regla: 'Ctrl-C lo detiene rápido (código 130)', porque: 'Un programa que no se deja detener se mata a la fuerza y deja basura.', enlace: `${CLIG}#signals` },
  'TER-11': { regla: 'Si se corta la tubería («| head»), termina en silencio', porque: '«… | head» es el uso más común; un error ahí ensucia scripts y registros.', enlace: 'https://github.com/BurntSushi/ripgrep/blob/master/crates/core/main.rs' },
  'TER-13': { regla: 'Los resultados van a stdout y los mensajes a stderr', porque: 'Si se mezclan, «programa > datos.csv» deja un archivo malo.', enlace: `${CLIG}#the-basics` },
  'TER-14': { regla: 'Sin terminal, no hay colores ni animaciones', porque: 'Los colores dentro de un archivo o de un registro son basura que rompe a otros programas.', enlace: `${CLIG}#output` },
  'TER-15': { regla: 'Respeta NO_COLOR', porque: 'Hay personas que lo necesitan: lectores de pantalla, daltonismo, terminales simples.', enlace: 'https://no-color.org/' },
  'TER-17': { regla: 'Ofrece salida para máquinas (--json)', porque: 'Los scripts y los agentes de IA no deben depender de columnas pensadas para personas.', enlace: `${CLIG}#output` },
  'TER-26': { regla: 'Revisa todo antes de cambiar archivos', porque: 'Quedar a medias es lo peor: unos archivos cambiados y otros no.', enlace: `${CLIG}#robustness-guidelines` },
  'TER-28': { regla: 'Nunca se queda esperando una respuesta si no hay terminal', porque: 'Una pregunta invisible («¿Seguro? [s/N]») cuelga para siempre a scripts y agentes.', enlace: `${CLIG}#interactivity` },
}
const r = (id: string, estado: ReglaPerfil['estado'], detalle: string, donde?: string[]): ReglaPerfil => ({ id, ...META_TER[id]!, estado, detalle, ...(donde?.length ? { donde: donde.slice(0, 20) } : {}) })

export interface OpcCorrer {
  entrada?: string | null
  env?: Record<string, string>
  /** Con terminal falsa (script). stdout y stderr salen juntos. */
  terminal?: boolean
  timeout?: number
}
/** Corre el programa (ya encerrado) con estos argumentos. */
export type Correr = (args: string[], o?: OpcCorrer) => Promise<Salida>
/** Corre un script de bash donde "$@" es el programa con sus argumentos (para tuberías y señales). */
export type CorrerBash = (script: string, args: string[], o?: OpcCorrer) => Promise<Salida>
export interface Muestras {
  /** Rutas relativas a la carpeta donde corre el programa. */
  chico: string
  grande: string
  /** Lo mismo en JSON (hay programas que solo leen JSON). */
  chicoJson: string
  grandeJson: string
  /** Dos archivos buenos en una carpeta propia, para ver si se cambian. */
  escribibles: string[]
  /** Lee el contenido actual de un archivo de muestra. */
  leer: (rel: string) => string | null
}

const ANSI = /\x1b\[/
const COLOR = /\x1b\[[0-9;]*m/
const GIRO = /\r(?!\n)/
const TRAZA = /Traceback \(most recent call last\)|panicked at|Exception in thread|goroutine \d+ \[running\]|at Object\.<anonymous>|UnhandledPromiseRejection|node:internal/
const PALABRAS_ERROR = /no such file|not found|does not exist|cannot (open|find|read)|can't open|no existe|no se encontr|error/i
const unaLinea = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 160)
const corto = (x: Salida) => (x.vencido ? 'se quedó esperando y lo detuve' : `terminó con ${x.codigo ?? x.senal}`)

export interface Corridas {
  ayuda: Salida
  h: Salida
  version: Salida
  mala: Salida
  sinArchivo: Salida
  nada: Salida
}
/** Las corridas básicas, sin terminal y con la entrada cerrada. */
export async function corridasBasicas(correr: Correr): Promise<Corridas> {
  const t = { timeout: 10_000 }
  const [ayuda, h, version, mala, sinArchivo, nada] = await Promise.all([
    correr(['--help'], t),
    correr(['-h'], t),
    correr(['--version'], t),
    correr(['--hepl'], t),
    correr(['no-existe-puzel.txt'], t),
    correr([], t),
  ])
  return { ayuda, h, version, mala, sinArchivo, nada }
}

export function ter01(c: Corridas, nombre: string): ReglaPerfil {
  const a = c.ayuda
  if (a.vencido) return r('TER-01', 'falta', '«--help» se quedó esperando y lo tuve que detener.')
  if (a.codigo !== 0) return r('TER-01', 'falta', `«--help» ${corto(a)}, no con 0.${a.error.trim() ? ` Dijo: «${unaLinea(a.error)}»` : ''}`)
  if (!a.salida.trim()) return r('TER-01', 'falta', a.error.trim() ? '«--help» escribe la ayuda en stderr (el canal de los mensajes de error), no en stdout.' : '«--help» no muestra nada.')
  if (!/(^|\s)--?[a-z]/im.test(a.salida)) return r('TER-01', 'falta', 'La ayuda no muestra ninguna opción.')
  if (c.h.codigo !== 0 || !(c.h.salida.trim() || c.h.error.trim())) return r('TER-01', 'falta', `«--help» funciona, pero «-h» ${corto(c.h)}. Que «-h» también muestre la ayuda.`)
  const dice = new RegExp(`${nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|usage|uso:`, 'i').test(a.salida)
  return r('TER-01', 'cumple', `«--help» y «-h» muestran la ayuda${dice ? '' : ' (aunque no dice cómo se llama el programa)'}.`)
}
export function ter06(c: Corridas): ReglaPerfil {
  const v = c.version
  if (v.codigo !== 0) return r('TER-06', 'falta', `«--version» ${corto(v)}.${v.error.trim() ? ` Dijo: «${unaLinea(v.error)}»` : ''}`)
  const texto = v.salida.trim() || v.error.trim()
  if (!/\d+\.\d+/.test(texto)) return r('TER-06', 'falta', `«--version» no muestra un número de versión: «${unaLinea(texto) || 'nada'}».`)
  return r('TER-06', 'cumple', `Dice «${unaLinea(texto.split('\n')[0]!)}».`)
}
export function ter07(c: Corridas): ReglaPerfil {
  const m = c.mala
  if (m.vencido) return r('TER-07', 'falta', 'Con «--hepl» (mal escrito) se quedó esperando.')
  if (m.codigo === 0) return r('TER-07', 'falta', 'Con «--hepl» (una opción que no existe) terminó con 0, como si todo estuviera bien. Debe decir que la opción no existe y terminar con otro número.')
  const nombra = /hepl/i.test(m.error + m.salida)
  const sugiere = /--help/.test(m.error + m.salida)
  return r('TER-07', 'cumple', `Rechaza «--hepl»${nombra ? ' y dice cuál opción no entendió' : ''}${sugiere ? ', y sugiere «--help»' : ''}.`)
}
export function ter08(c: Corridas): ReglaPerfil {
  const malos: string[] = []
  if (c.ayuda.codigo !== 0 && c.version.codigo !== 0) malos.push(`ni «--help» ni «--version» terminan con 0 (${c.ayuda.codigo}, ${c.version.codigo})`)
  if (c.mala.codigo === 0) malos.push('con una opción que no existe termina con 0')
  const s = c.sinArchivo
  if (s.codigo === 0 && /no-existe-puzel/.test(s.salida + s.error) && PALABRAS_ERROR.test(s.salida + s.error)) malos.push(`con un archivo que no existe avisa un error («${unaLinea(s.error || s.salida)}»), pero termina con 0`)
  return malos.length ? r('TER-08', 'falta', 'Dice que todo salió bien cuando no es así.', malos) : r('TER-08', 'cumple', `Termina con 0 cuando funciona y con otro número cuando falla (opción mala: ${c.mala.codigo}${s.codigo ? `, archivo que no existe: ${s.codigo}` : ''}).`)
}
export function ter13(c: Corridas): ReglaPerfil {
  const malos: string[] = []
  if (c.ayuda.codigo === 0 && !c.ayuda.salida.trim() && c.ayuda.error.trim()) malos.push('la ayuda sale por stderr')
  if (c.version.codigo === 0 && !c.version.salida.trim() && c.version.error.trim()) malos.push('la versión sale por stderr')
  if (c.mala.codigo !== 0 && /hepl|unknown|unrecognized|invalid|no existe|desconocid/i.test(c.mala.salida) && !c.mala.error.trim()) malos.push('el aviso de la opción mala sale por stdout, mezclado con los resultados')
  if (c.sinArchivo.codigo !== 0 && /no-existe-puzel/.test(c.sinArchivo.salida) && !c.sinArchivo.error.trim()) malos.push('el aviso del archivo que no existe sale por stdout')
  return malos.length ? r('TER-13', 'falta', 'Mezcla los mensajes con los resultados.', malos) : r('TER-13', 'cumple', 'La ayuda y la versión salen por stdout, y los errores por stderr.')
}
export function ter14(c: Corridas): ReglaPerfil {
  const malos: string[] = []
  for (const [n, x] of Object.entries(c) as [string, Salida][]) {
    for (const [canal, t] of [['stdout', x.salida], ['stderr', x.error]] as const) {
      if (ANSI.test(t)) malos.push(`${NOMBRE[n]}: colores en ${canal} aunque no hay terminal`)
      else if (GIRO.test(t)) malos.push(`${NOMBRE[n]}: animación (\\r) en ${canal}`)
    }
  }
  return malos.length ? r('TER-14', 'falta', 'Escribe colores o animaciones aunque la salida vaya a un archivo o a otro programa. Revisa si la salida es una terminal antes de usarlos.', malos) : r('TER-14', 'cumple', 'Sin terminal no escribe colores ni animaciones.')
}
const NOMBRE: Record<string, string> = { ayuda: '--help', h: '-h', version: '--version', mala: '--hepl', sinArchivo: 'archivo que no existe', nada: 'sin nada' }

export async function ter15(correr: Correr, m: Muestras): Promise<ReglaPerfil> {
  const casos = [['--help'], [m.chico]]
  const con = await Promise.all(casos.map((a) => correr(a, { terminal: true, env: { TERM: 'xterm-256color' }, timeout: 10_000 })))
  if (con.every((x) => x.codigo == null && !x.salida && /script|pty|openpty/i.test(x.error))) return r('TER-15', 'sin-medir', 'No pude abrir una terminal falsa para probarlo.')
  const sin = await Promise.all(casos.map((a) => correr(a, { terminal: true, env: { TERM: 'xterm-256color', NO_COLOR: '1' }, timeout: 10_000 })))
  const usaColor = con.some((x) => COLOR.test(x.salida))
  const malos = sin.flatMap((x, i) => (COLOR.test(x.salida) ? [`${casos[i]![0] === m.chico ? 'leyendo un archivo' : casos[i]!.join(' ')}: sigue con colores`] : []))
  if (malos.length) return r('TER-15', 'falta', 'Con NO_COLOR=1 sigue usando colores.', malos)
  return r('TER-15', 'cumple', usaColor ? 'Usa colores en la terminal y los apaga con NO_COLOR.' : 'No usa colores, así que no molesta a nadie.')
}

/** Busca una forma de que el programa escriba mucho (para cortarle la tubería). */
async function muchaSalida(bash: CorrerBash, m: Muestras): Promise<{ args: string[]; entrada: string } | null> {
  for (const c of [{ args: [m.grande], entrada: '' }, { args: [], entrada: m.grande }, { args: ['-'], entrada: m.grande }, { args: [m.grandeJson], entrada: '' }, { args: [], entrada: m.grandeJson }]) {
    const x = await bash(`"$@" ${c.entrada ? `< '${c.entrada}'` : '</dev/null'} | wc -c; exit \${PIPESTATUS[0]}`, c.args, { timeout: 30_000 })
    if (x.codigo === 0 && Number(x.salida.trim()) > 256 * 1024) return c
  }
  return null
}
export async function ter11(bash: CorrerBash, m: Muestras): Promise<ReglaPerfil> {
  const c = await muchaSalida(bash, m)
  if (!c) return r('TER-11', 'sin-medir', 'No encontré cómo hacerle escribir mucho (ni con un archivo grande ni por la entrada), así que no pude cortarle la tubería.')
  const x = await bash(`"$@" ${c.entrada ? `< '${c.entrada}'` : '</dev/null'} | head -c 100 > /dev/null; exit \${PIPESTATUS[0]}`, c.args, { timeout: 15_000 })
  const como = c.entrada ? 'leyendo un archivo grande por la entrada' : 'con un archivo grande'
  if (x.vencido) return r('TER-11', 'falta', `Con «| head» (${como}) no terminó: siguió trabajando aunque nadie leía.`)
  if (/broken ?pipe|EPIPE|os error 32/i.test(x.error) || TRAZA.test(x.error)) return r('TER-11', 'falta', `Con «| head» (${como}) muestra un error: «${unaLinea(x.error.split('\n').find((l) => /pipe|EPIPE|Error|panicked/i.test(l)) ?? x.error)}». Debe terminar en silencio.`)
  return r('TER-11', 'cumple', `Con «| head» (${como}) termina en silencio.`)
}

export async function ter10(bash: CorrerBash): Promise<ReglaPerfil> {
  const script = `set -m
"$@" < <(sleep 30) >/dev/null 2>&1 &
p=$!
sleep 1
if ! kill -0 "$p" 2>/dev/null; then wait "$p"; echo "PUZEL termino $?"; exit 0; fi
kill -INT "$p"
t=$(date +%s%N)
for i in $(seq 1 40); do kill -0 "$p" 2>/dev/null || break; sleep 0.05; done
if kill -0 "$p" 2>/dev/null; then kill -KILL "$p" 2>/dev/null; echo "PUZEL sigue"; exit 0; fi
wait "$p"; c=$?
echo "PUZEL codigo $c $(( ($(date +%s%N) - t) / 1000000 ))"`
  for (const args of [[], ['-']]) {
    const x = await bash(script, args, { timeout: 20_000 })
    const m = /PUZEL (termino|sigue|codigo)\s*(\d+)?\s*(\d+)?/.exec(x.salida)
    if (!m) return r('TER-10', 'sin-medir', 'No pude mandarle Ctrl-C.')
    if (m[1] === 'termino') continue
    if (m[1] === 'sigue') return r('TER-10', 'falta', 'Le mandé Ctrl-C y siguió funcionando más de 2 segundos. Tuve que detenerlo a la fuerza.')
    const codigo = Number(m[2])
    return codigo === 130 ? r('TER-10', 'cumple', `Con Ctrl-C se detuvo en ${m[3]} ms, con el código 130.`) : r('TER-10', 'falta', `Con Ctrl-C se detuvo, pero con el código ${codigo} en vez de 130.`)
  }
  return r('TER-10', 'sin-medir', 'Terminó solo antes de que pudiera mandarle Ctrl-C (no se queda trabajando sin archivos).')
}

export function ter28(c: Corridas): ReglaPerfil {
  const colgados = (Object.entries(c) as [string, Salida][]).filter(([, x]) => x.vencido).map(([n]) => NOMBRE[n]!)
  return colgados.length ? r('TER-28', 'falta', 'Sin terminal y sin nada que leer, se quedó esperando más de 10 segundos. Si necesita un dato, que falle diciendo qué opción pasar.', colgados.map((n) => `${n}: se quedó esperando`)) : r('TER-28', 'cumple', 'Sin terminal nunca se queda esperando una respuesta.')
}

const ESCRIBE = [/(^|[\s,[])(--write)\b/, /(^|[\s,[])(--in-place)\b/, /(^|[\s,[])(--fix)\b/, /(^|[\s,[])(--overwrite)\b/, /(^|[\s,])(-w)\b[^\n]*(writ|in.?place|overwrit|modif|sobrescrib|escrib)/i, /(^|[\s,])(-i)\b[^\n]*(in.?place|overwrit|edit file|modif|sobrescrib)/i]
export async function ter26(correr: Correr, ayuda: string, m: Muestras): Promise<ReglaPerfil> {
  const op = ESCRIBE.map((re) => re.exec(ayuda)?.[2]).find(Boolean)
  if (!op) return r('TER-26', 'sin-medir', 'No vi en la ayuda una opción que cambie archivos (como --write o --in-place).')
  const antes = m.escribibles.map((f) => m.leer(f))
  const x = await correr([op, ...m.escribibles, `${m.escribibles[0]!.split('/').slice(0, -1).join('/')}/no-existe-puzel.txt`], { timeout: 15_000 })
  const cambiados = m.escribibles.filter((f, i) => m.leer(f) !== antes[i])
  if (cambiados.length) return r('TER-26', 'falta', `Con «${op}» y un archivo que no existe al final, cambió los otros antes de avisar el error. Debe revisar todo primero.`, cambiados.map((f) => `${f.split('/').pop()} quedó cambiado`))
  return r('TER-26', 'cumple', `Con «${op}» y un archivo que no existe, no cambió nada${x.codigo ? ` y terminó con ${x.codigo}` : ''}.`)
}

const opcionJson = (ayuda: string): string[] | null =>
  /(^|[\s,[])--json\b/.test(ayuda) ? ['--json'] : /--format[ =][^\n]*json/i.test(ayuda) ? ['--format', 'json'] : /--output[ =][^\n]*json/i.test(ayuda) ? ['--output', 'json'] : /(^|\s)-o[ ,][^\n]*json/i.test(ayuda) ? ['-o', 'json'] : null
const esJson = (t: string) => {
  const s = t.trim()
  if (!s) return false
  try {
    JSON.parse(s)
    return true
  } catch {
    return s.split('\n').filter((l) => l.trim()).every((l) => {
      try {
        JSON.parse(l)
        return true
      } catch {
        return false
      }
    })
  }
}
export async function ter17(correr: Correr, ayuda: string, m: Muestras): Promise<ReglaPerfil> {
  const op = opcionJson(ayuda)
  if (!op) {
    return /^\s*(list|ls|status|show|info|table|search|get|stats)\b/im.test(ayuda)
      ? r('TER-17', 'falta', 'Muestra listas o tablas, pero no tiene «--json» para que otros programas las lean sin adivinar columnas.')
      : r('TER-17', 'sin-medir', 'No parece mostrar tablas o listas, así que no necesita salida para máquinas.')
  }
  for (const args of [[...op, m.chico], [...op, m.chicoJson], op]) {
    const a = await correr(args, { timeout: 10_000 })
    if (a.codigo !== 0 || !a.salida.trim()) continue
    if (!esJson(a.salida)) return r('TER-17', 'falta', `«${op.join(' ')}» no escribe JSON válido.`)
    const b = await correr(args, { timeout: 10_000 })
    return b.salida === a.salida ? r('TER-17', 'cumple', `«${op.join(' ')}» escribe JSON válido y estable.`) : r('TER-17', 'falta', `«${op.join(' ')}» escribe JSON distinto cada vez con lo mismo.`)
  }
  return r('TER-17', 'sin-medir', `Tiene «${op.join(' ')}», pero no supe con qué datos probarla.`)
}

/** Las 10 primeras (12 reglas) del perfil de terminal. */
export async function reglasTerminal(correr: Correr, bash: CorrerBash, m: Muestras, nombre: string): Promise<{ reglas: ReglaPerfil[]; corridas: Corridas }> {
  const c = await corridasBasicas(correr)
  const ayuda = c.ayuda.salida || c.ayuda.error || c.h.salida
  const [t15, t11, t10, t26, t17] = [await ter15(correr, m), await ter11(bash, m), await ter10(bash), await ter26(correr, ayuda, m), await ter17(correr, ayuda, m)]
  return { reglas: [ter08(c), ter28(c), ter13(c), ter01(c, nombre), ter06(c), ter14(c), t15, t11, ter07(c), t26, t17, t10], corridas: c }
}
