/**
 * Reglas de programas de terminal (docs/reglas/terminal.md, sus 10 primeras). El programa se usa desde afuera, como lo
 * haría un script o un agente de IA: sin terminal (tuberías) y con una terminal falsa (`script`), siempre encerrado,
 * sin red, con una carpeta personal nueva y tiempo máximo. Se mira el código de salida, stdout, stderr y el tiempo.
 */
import { t } from '../idioma'
import type { Salida } from './herramientas'
import type { ReglaPerfil } from './tipos'

const CLIG = 'https://clig.dev/'
export const META_TER: Record<string, { regla: string; porque: string; enlace: string }> = {
  'TER-01': { get regla() { return t('perfiles-universales.meta.ter01.regla') }, get porque() { return t('perfiles-universales.meta.ter01.porque') }, enlace: `${CLIG}#help` },
  'TER-06': { get regla() { return t('perfiles-universales.meta.ter06.regla') }, get porque() { return t('perfiles-universales.meta.ter06.porque') }, enlace: 'https://www.gnu.org/prep/standards/html_node/_002d_002dversion.html' },
  'TER-07': { get regla() { return t('perfiles-universales.meta.ter07.regla') }, get porque() { return t('perfiles-universales.meta.ter07.porque') }, enlace: `${CLIG}#arguments-and-flags` },
  'TER-08': { get regla() { return t('perfiles-universales.meta.ter08.regla') }, get porque() { return t('perfiles-universales.meta.ter08.porque') }, enlace: `${CLIG}#the-basics` },
  'TER-10': { get regla() { return t('perfiles-universales.meta.ter10.regla') }, get porque() { return t('perfiles-universales.meta.ter10.porque') }, enlace: `${CLIG}#signals` },
  'TER-11': { get regla() { return t('perfiles-universales.meta.ter11.regla') }, get porque() { return t('perfiles-universales.meta.ter11.porque') }, enlace: 'https://github.com/BurntSushi/ripgrep/blob/master/crates/core/main.rs' },
  'TER-13': { get regla() { return t('perfiles-universales.meta.ter13.regla') }, get porque() { return t('perfiles-universales.meta.ter13.porque') }, enlace: `${CLIG}#the-basics` },
  'TER-14': { get regla() { return t('perfiles-universales.meta.ter14.regla') }, get porque() { return t('perfiles-universales.meta.ter14.porque') }, enlace: `${CLIG}#output` },
  'TER-15': { get regla() { return t('perfiles-universales.meta.ter15.regla') }, get porque() { return t('perfiles-universales.meta.ter15.porque') }, enlace: 'https://no-color.org/' },
  'TER-17': { get regla() { return t('perfiles-universales.meta.ter17.regla') }, get porque() { return t('perfiles-universales.meta.ter17.porque') }, enlace: `${CLIG}#output` },
  'TER-26': { get regla() { return t('perfiles-universales.meta.ter26.regla') }, get porque() { return t('perfiles-universales.meta.ter26.porque') }, enlace: `${CLIG}#robustness-guidelines` },
  'TER-28': { get regla() { return t('perfiles-universales.meta.ter28.regla') }, get porque() { return t('perfiles-universales.meta.ter28.porque') }, enlace: `${CLIG}#interactivity` },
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
const corto = (x: Salida) => (x.vencido ? t('perfiles-universales.terminal.corto.vencido') : t('perfiles-universales.terminal.corto.codigo', { valor: String(x.codigo ?? x.senal) }))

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
  if (a.vencido) return r('TER-01', 'falta', t('perfiles-universales.ter01.vencido'))
  if (a.codigo !== 0) return r('TER-01', 'falta', t('perfiles-universales.ter01.falta.codigo', { corto: corto(a), dijo: a.error.trim() ? t('perfiles-universales.terminal.dijo', { texto: unaLinea(a.error) }) : '' }))
  if (!a.salida.trim()) return r('TER-01', 'falta', a.error.trim() ? t('perfiles-universales.ter01.stderr') : t('perfiles-universales.ter01.sin_salida'))
  if (!/(^|\s)--?[a-z]/im.test(a.salida)) return r('TER-01', 'falta', t('perfiles-universales.ter01.sin_opciones'))
  if (c.h.codigo !== 0 || !(c.h.salida.trim() || c.h.error.trim())) return r('TER-01', 'falta', t('perfiles-universales.ter01.h_falla', { corto: corto(c.h) }))
  const dice = new RegExp(`${nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|usage|uso:`, 'i').test(a.salida)
  return r('TER-01', 'cumple', t('perfiles-universales.ter01.cumple', { nota: dice ? '' : t('perfiles-universales.ter01.sin_nombre') }))
}
export function ter06(c: Corridas): ReglaPerfil {
  const v = c.version
  if (v.codigo !== 0) return r('TER-06', 'falta', t('perfiles-universales.ter06.falta', { corto: corto(v), dijo: v.error.trim() ? t('perfiles-universales.terminal.dijo', { texto: unaLinea(v.error) }) : '' }))
  const texto = v.salida.trim() || v.error.trim()
  if (!/\d+\.\d+/.test(texto)) return r('TER-06', 'falta', t('perfiles-universales.ter06.sin_version', { texto: unaLinea(texto) || t('perfiles-universales.terminal.nada') }))
  return r('TER-06', 'cumple', t('perfiles-universales.ter06.cumple', { texto: unaLinea(texto.split('\n')[0]!) }))
}
export function ter07(c: Corridas): ReglaPerfil {
  const m = c.mala
  if (m.vencido) return r('TER-07', 'falta', t('perfiles-universales.ter07.vencido'))
  if (m.codigo === 0) return r('TER-07', 'falta', t('perfiles-universales.ter07.termino_bien'))
  const nombra = /hepl/i.test(m.error + m.salida)
  const sugiere = /--help/.test(m.error + m.salida)
  return r('TER-07', 'cumple', t('perfiles-universales.ter07.cumple', { nombra: nombra ? t('perfiles-universales.ter07.nombra') : '', sugiere: sugiere ? t('perfiles-universales.ter07.sugiere') : '' }))
}
export function ter08(c: Corridas): ReglaPerfil {
  const malos: string[] = []
  if (c.ayuda.codigo !== 0 && c.version.codigo !== 0) malos.push(t('perfiles-universales.ter08.malos.ayuda_version', { ayuda: String(c.ayuda.codigo), version: String(c.version.codigo) }))
  if (c.mala.codigo === 0) malos.push(t('perfiles-universales.ter08.malos.opcion'))
  const s = c.sinArchivo
  if (s.codigo === 0 && /no-existe-puzel/.test(s.salida + s.error) && PALABRAS_ERROR.test(s.salida + s.error)) malos.push(t('perfiles-universales.ter08.malos.archivo', { texto: unaLinea(s.error || s.salida) }))
  return malos.length ? r('TER-08', 'falta', t('perfiles-universales.ter08.falta'), malos) : r('TER-08', 'cumple', t('perfiles-universales.ter08.cumple', { mala: String(c.mala.codigo), archivo: s.codigo ? t('perfiles-universales.ter08.archivo', { codigo: s.codigo }) : '' }))
}
export function ter13(c: Corridas): ReglaPerfil {
  const malos: string[] = []
  if (c.ayuda.codigo === 0 && !c.ayuda.salida.trim() && c.ayuda.error.trim()) malos.push(t('perfiles-universales.ter13.ayuda_stderr'))
  if (c.version.codigo === 0 && !c.version.salida.trim() && c.version.error.trim()) malos.push(t('perfiles-universales.ter13.version_stderr'))
  if (c.mala.codigo !== 0 && /hepl|unknown|unrecognized|invalid|no existe|desconocid/i.test(c.mala.salida) && !c.mala.error.trim()) malos.push(t('perfiles-universales.ter13.opcion_stdout'))
  if (c.sinArchivo.codigo !== 0 && /no-existe-puzel/.test(c.sinArchivo.salida) && !c.sinArchivo.error.trim()) malos.push(t('perfiles-universales.ter13.archivo_stdout'))
  return malos.length ? r('TER-13', 'falta', t('perfiles-universales.ter13.falta'), malos) : r('TER-13', 'cumple', t('perfiles-universales.ter13.cumple'))
}
export function ter14(c: Corridas): ReglaPerfil {
  const malos: string[] = []
  for (const [n, x] of Object.entries(c) as [string, Salida][]) {
    for (const [canal, texto] of [['stdout', x.salida], ['stderr', x.error]] as const) {
      if (ANSI.test(texto)) malos.push(t('perfiles-universales.ter14.colores', { nombre: NOMBRE[n] ?? '', canal }))
      else if (GIRO.test(texto)) malos.push(t('perfiles-universales.ter14.animacion', { nombre: NOMBRE[n] ?? '', canal }))
    }
  }
  return malos.length ? r('TER-14', 'falta', t('perfiles-universales.ter14.falta'), malos) : r('TER-14', 'cumple', t('perfiles-universales.ter14.cumple'))
}
const NOMBRE: Record<string, string> = { ayuda: '--help', h: '-h', version: '--version', mala: '--hepl', get sinArchivo() { return t('perfiles-universales.terminal.nombre.sin_archivo') }, get nada() { return t('perfiles-universales.terminal.nombre.sin_nada') } }

export async function ter15(correr: Correr, m: Muestras): Promise<ReglaPerfil> {
  const casos = [['--help'], [m.chico]]
  const con = await Promise.all(casos.map((a) => correr(a, { terminal: true, env: { TERM: 'xterm-256color' }, timeout: 10_000 })))
  if (con.every((x) => x.codigo == null && !x.salida && /script|pty|openpty/i.test(x.error))) return r('TER-15', 'sin-medir', t('perfiles-universales.ter15.sin_terminal'))
  const sin = await Promise.all(casos.map((a) => correr(a, { terminal: true, env: { TERM: 'xterm-256color', NO_COLOR: '1' }, timeout: 10_000 })))
  const usaColor = con.some((x) => COLOR.test(x.salida))
  const malos = sin.flatMap((x, i) => (COLOR.test(x.salida) ? [t('perfiles-universales.ter15.sigue_colores', { caso: casos[i]![0] === m.chico ? t('perfiles-universales.ter15.leyendo_archivo') : casos[i]!.join(' ') })] : []))
  if (malos.length) return r('TER-15', 'falta', t('perfiles-universales.ter15.falta'), malos)
  return r('TER-15', 'cumple', usaColor ? t('perfiles-universales.ter15.cumple.con_colores') : t('perfiles-universales.ter15.cumple.sin_colores'))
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
  if (!c) return r('TER-11', 'sin-medir', t('perfiles-universales.ter11.sin_mucha_salida'))
  const x = await bash(`"$@" ${c.entrada ? `< '${c.entrada}'` : '</dev/null'} | head -c 100 > /dev/null; exit \${PIPESTATUS[0]}`, c.args, { timeout: 15_000 })
  const como = c.entrada ? t('perfiles-universales.ter11.como.entrada') : t('perfiles-universales.ter11.como.archivo')
  if (x.vencido) return r('TER-11', 'falta', t('perfiles-universales.ter11.falta.no_termino', { como }))
  if (/broken ?pipe|EPIPE|os error 32/i.test(x.error) || TRAZA.test(x.error)) return r('TER-11', 'falta', t('perfiles-universales.ter11.falta.error', { como, error: unaLinea(x.error.split('\n').find((l) => /pipe|EPIPE|Error|panicked/i.test(l)) ?? x.error) }))
  return r('TER-11', 'cumple', t('perfiles-universales.ter11.cumple', { como }))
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
    if (!m) return r('TER-10', 'sin-medir', t('perfiles-universales.ter10.sin_ctrl_c'))
    if (m[1] === 'termino') continue
    if (m[1] === 'sigue') return r('TER-10', 'falta', t('perfiles-universales.ter10.falta.sigue'))
    const codigo = Number(m[2])
    return codigo === 130 ? r('TER-10', 'cumple', t('perfiles-universales.ter10.cumple', { ms: m[3] ?? '' })) : r('TER-10', 'falta', t('perfiles-universales.ter10.falta.codigo', { codigo }))
  }
  return r('TER-10', 'sin-medir', t('perfiles-universales.ter10.sin_medir.termino'))
}

export function ter28(c: Corridas): ReglaPerfil {
  const colgados = (Object.entries(c) as [string, Salida][]).filter(([, x]) => x.vencido).map(([n]) => NOMBRE[n]!)
  return colgados.length ? r('TER-28', 'falta', t('perfiles-universales.ter28.falta'), colgados.map((n) => t('perfiles-universales.ter28.donde', { nombre: n }))) : r('TER-28', 'cumple', t('perfiles-universales.ter28.cumple'))
}

const ESCRIBE = [/(^|[\s,[])(--write)\b/, /(^|[\s,[])(--in-place)\b/, /(^|[\s,[])(--fix)\b/, /(^|[\s,[])(--overwrite)\b/, /(^|[\s,])(-w)\b[^\n]*(writ|in.?place|overwrit|modif|sobrescrib|escrib)/i, /(^|[\s,])(-i)\b[^\n]*(in.?place|overwrit|edit file|modif|sobrescrib)/i]
export async function ter26(correr: Correr, ayuda: string, m: Muestras): Promise<ReglaPerfil> {
  const op = ESCRIBE.map((re) => re.exec(ayuda)?.[2]).find(Boolean)
  if (!op) return r('TER-26', 'sin-medir', t('perfiles-universales.ter26.sin_opcion'))
  const antes = m.escribibles.map((f) => m.leer(f))
  const x = await correr([op, ...m.escribibles, `${m.escribibles[0]!.split('/').slice(0, -1).join('/')}/no-existe-puzel.txt`], { timeout: 15_000 })
  const cambiados = m.escribibles.filter((f, i) => m.leer(f) !== antes[i])
  if (cambiados.length) return r('TER-26', 'falta', t('perfiles-universales.ter26.falta', { opcion: op }), cambiados.map((f) => t('perfiles-universales.ter26.donde', { archivo: f.split('/').pop() ?? '' })))
  return r('TER-26', 'cumple', t('perfiles-universales.ter26.cumple', { opcion: op, codigo: x.codigo ? t('perfiles-universales.ter26.termino', { codigo: x.codigo }) : '' }))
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
      ? r('TER-17', 'falta', t('perfiles-universales.ter17.falta.tablas'))
      : r('TER-17', 'sin-medir', t('perfiles-universales.ter17.sin_medir'))
  }
  for (const args of [[...op, m.chico], [...op, m.chicoJson], op]) {
    const a = await correr(args, { timeout: 10_000 })
    if (a.codigo !== 0 || !a.salida.trim()) continue
    if (!esJson(a.salida)) return r('TER-17', 'falta', t('perfiles-universales.ter17.json_invalido', { opcion: op.join(' ') }))
    const b = await correr(args, { timeout: 10_000 })
    return b.salida === a.salida ? r('TER-17', 'cumple', t('perfiles-universales.ter17.cumple', { opcion: op.join(' ') })) : r('TER-17', 'falta', t('perfiles-universales.ter17.falta.inestable', { opcion: op.join(' ') }))
  }
  return r('TER-17', 'sin-medir', t('perfiles-universales.ter17.sin_datos', { opcion: op.join(' ') }))
}

/** Las 10 primeras (12 reglas) del perfil de terminal. */
export async function reglasTerminal(correr: Correr, bash: CorrerBash, m: Muestras, nombre: string): Promise<{ reglas: ReglaPerfil[]; corridas: Corridas }> {
  const c = await corridasBasicas(correr)
  const ayuda = c.ayuda.salida || c.ayuda.error || c.h.salida
  const [t15, t11, t10, t26, t17] = [await ter15(correr, m), await ter11(bash, m), await ter10(bash), await ter26(correr, ayuda, m), await ter17(correr, ayuda, m)]
  return { reglas: [ter08(c), ter28(c), ter13(c), ter01(c, nombre), ter06(c), ter14(c), t15, t11, ter07(c), t26, t17, t10], corridas: c }
}
