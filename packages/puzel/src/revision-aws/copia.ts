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
// { "name": "DB_PASSWORD", "value": "…" }. Si cerca hay un nombre de clave, el valor se tapa, aunque alguno sobre.
const NOMBRE = /pass|secret|token|clave|contrasena|credential|api_?key|access_?key|private_?key|connection_?string|database_?url/i
const VALOR = /((?:^|[\s{,"'-])(?:default|default_?value|parameter_?value|value|valor)["']?\s{0,20}[:=]\s{0,20})("[^"\n]{1,2000}"|'[^'\n]{1,2000}'|[^\s"'{[,}][^\s,}]{0,2000})/gi
const valoresAparte = (ls: string[]) =>
  ls.map((l, i) => {
    if (l.length > 4000 || !/default|value|valor/i.test(l) || !NOMBRE.test(ls.slice(Math.max(0, i - 4), i + 3).join('\n').slice(0, 20_000))) return l
    // una referencia (var.x, ${…}, !Ref) no es una clave, y true, false o un número chico tampoco
    return l.replace(VALOR, (todo, antes: string, v: string) => (/^["']?(\$\{|!|(var|local|data|module|aws_\w+|each|self|process\.env)\.|(true|false|null|\d{1,5})["']?$)/.test(v) ? todo : `${antes}${/^["']/.test(v) ? v[0] + TAPADO + v[0] : TAPADO}`))
  })

/** El mismo texto, con los mismos renglones, sin valores secretos. */
export function sinClaves(texto: string): string {
  const ls = texto
    // una llave privada ocupa varios renglones: se tapan todos y se conservan los saltos
    .replace(/-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}[\s\S]*?(?:-{5}END [A-Z ]*PRIVATE KEY-{5}|$)/g, (x) => x.split('\n').map(() => TAPADO).join('\n'))
    .split('\n')
    // un renglón enorme es código armado, y buscar claves en él puede tardar minutos
    .map((l) => (l.length > 4000 ? TAPADO : masClaves(tapar(l))))
  return valoresAparte(ls).join('\n')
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
