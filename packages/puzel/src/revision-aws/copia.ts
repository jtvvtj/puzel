/**
 * Lo único que ve la IA de la app: una copia de los archivos que lee «Arquitectura» (código y configuración, sin .env, sin
 * enlaces y con topes), con las claves tapadas en su mismo renglón. Nada más pasa: ni datos, ni Git, ni estados de Terraform.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { leerCarpeta, tapar, type Archivo } from '../arquitectura/leer'

export const TAPADO = '•••'
const masClaves = (s: string) =>
  s
    // nombres de clave que `tapar` no conoce, con su valor escrito (`${…}` es código, no una clave)
    .replace(/((?:pass|clave|contrasena|credential|connection_?string)\w*["']?\s*[:=]\s*["'`])([^"'`\s${}()]{4,})(["'`])/gi, `$1${TAPADO}$3`)
    // un texto largo al azar entre comillas (las claves secretas de AWS tienen 40 letras)
    .replace(/(["'`])([A-Za-z0-9/+=_-]{32,})\1/g, (todo, c: string, x: string) => (/\d/.test(x) && /[a-z]/.test(x) && /[A-Z]/.test(x) ? `${c}${TAPADO}${c}` : todo))

// Terraform, CloudFormation y ECS escriben el nombre y el valor aparte: variable "db_password" { default = "…" },
// { "name": "DB_PASSWORD", "value": "…" }. Si el bloque habla de una clave, se tapa desde el valor hasta el final del
// renglón, y los que siguen si el valor ocupa varios. Puede tapar de más: es preferible a mandar una clave.
const NOMBRE = /pass|secret|token|clave|contrasena|credential|api_?key|access_?key|private_?key|connection_?string|database_?url|sensitive["']?\s*[:=]\s*["']?true|noecho["']?\s*[:=]\s*["']?true/i
const VALOR = /(?:^|[\s{,"'-])(?:default|default_?value|parameter_?value|value|valor)["']?\s{0,20}[:=]/i
/** Una clave con su nombre cuyo valor sigue en los renglones de abajo. */
const ABRE_VARIOS = /^([\s"'-]*[\w.-]{0,80}["']?\s{0,20}[:=])\s{0,20}(?:<<|(?:![\w!]{1,40}\s+)?[|>][-+\d]{0,3}\s*(?:#.*)?$)/
/** Todo el valor es una referencia, un sí o no, o un número chico: ahí no hay una clave. */
const NO_ES_CLAVE = /^\s*(?:"\$\{[^{}"]*\}"|!(?:Ref|GetAtt|ImportValue)\s+[\w.:-]+|(?:var|local|data|module|each|self)\.[\w.[\]"]+|["']?(?:true|false|null|\d{1,5})["']?)[\s,;}\]]*$/
const ALCANCE = 200
const sangria = (l: string) => /^[\s-]*/.exec(l)![0].length
/** Cuántos quedan abiertos (llaves y corchetes, y los demás que se pidan), sin contar textos ni comentarios. */
function saldo(l: string, abren = '{[', cierran = '}]'): number {
  let n = 0
  let comilla = ''
  for (let i = 0; i < Math.min(l.length, 4000); i++) {
    const x = l[i]!
    if (comilla) {
      if (x === '\\') i++
      else if (x === comilla) comilla = ''
    } else if (x === '"' || x === "'") comilla = x
    else if ((x === '#' || (x === '/' && l[i + 1] === '/')) && (i === 0 || /\s/.test(l[i - 1]!))) break
    else if (abren.includes(x)) n++
    else if (cierran.includes(x)) n--
  }
  return n
}
const saldoValor = (l: string) => saldo(l, '{[(', '}])')

/** El bloque donde está el renglón, por llaves (Terraform, JSON) y por sangría (YAML), con el renglón que lo abre. */
function bloque(ls: string[], i: number): string {
  const mia = sangria(ls[i]!)
  const r = [ls[i]!]
  let porLlaves = true
  let porSangria = true
  for (let k = i - 1, d = 0; k >= 0 && i - k < ALCANCE && (porLlaves || porSangria); k--) {
    const l = ls[k]!.slice(0, 4000)
    r.push(l)
    if ((d += saldo(l)) > 0) porLlaves = false
    if (l.trim() && sangria(l) < mia) porSangria = false
  }
  for (let k = i + 1, d = Math.max(0, saldo(ls[i]!)); k < ls.length && k - i < ALCANCE; k++) {
    const l = ls[k]!.slice(0, 4000)
    if ((d += saldo(l)) < 0 || (l.trim() && sangria(l) < mia)) break
    r.push(l)
  }
  return r.join('\n')
}
function valoresAparte(ls: string[]): string[] {
  const r = [...ls]
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i]!
    if (l.length > 4000) continue
    const v = VALOR.exec(l)
    const varios = v || !NOMBRE.test(l) ? null : ABRE_VARIOS.exec(l)
    if (!v && !varios) continue
    const fin = v ? v.index + v[0].length : varios![1]!.length
    const valor = l.slice(fin)
    if (!varios && (NO_ES_CLAVE.test(valor) || !NOMBRE.test(bloque(ls, i)))) continue
    if (valor.trim()) r[i] = `${l.slice(0, fin)} ${TAPADO}`
    // lo que sigue del mismo valor: hasta la marca de cierre, mientras quede algo abierto, o con más sangría
    const marca = /<<[-~]?\s*["']?(\w+)/.exec(valor)?.[1]
    let abierto = saldoValor(valor)
    let k = i + 1
    for (; k < ls.length; k++) {
      const x = ls[k]!
      if (marca ? x.trim() === marca : abierto <= 0 && x.trim() && sangria(x) <= sangria(l)) break
      abierto += saldoValor(x)
      if (x.trim() && !/^[\s\]}),;]*$/.test(x)) r[k] = TAPADO
    }
    i = k - 1
  }
  return r
}

/** El mismo texto, con los mismos renglones, sin valores secretos. */
export function sinClaves(texto: string): string {
  const ls = texto
    // una llave privada ocupa varios renglones: se tapan todos y se conservan los saltos
    .replace(/-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}[\s\S]*?(?:-{5}END [A-Z ]*PRIVATE KEY-{5}|$)/g, (x) => x.split('\n').map(() => TAPADO).join('\n'))
    .split('\n')
  // primero los de varios renglones, con el texto tal cual; después, renglón por renglón. Uno enorme es código armado, y
  // buscar claves en él puede tardar minutos
  return valoresAparte(ls).map((l) => (l.length > 4000 ? TAPADO : masClaves(tapar(l)))).join('\n')
}

export interface Mirada { archivos: Map<string, Archivo>; huella: string; cortado: boolean; letras: number }

/** Los archivos que se revisan, ya sin claves. La huella es de su contenido: guardar sin cambiar nada no la mueve. */
export function mirar(dir: string): Mirada {
  const l = leerCarpeta(dir)
  const h = createHash('sha256')
  const archivos = new Map<string, Archivo>()
  let letras = 0
  for (const a of l.archivos) {
    h.update(`${a.ruta}\0${a.texto}\0`)
    const texto = sinClaves(a.texto)
    letras += texto.length
    archivos.set(a.ruta, { ruta: a.ruta, texto })
  }
  return { archivos, huella: h.digest('hex').slice(0, 16), cortado: l.cortado || l.enlaces.length > 0, letras }
}

export function escribirCopia(m: Mirada, carpeta: string): void {
  for (const a of m.archivos.values()) {
    const f = join(carpeta, a.ruta)
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, a.texto)
  }
}
