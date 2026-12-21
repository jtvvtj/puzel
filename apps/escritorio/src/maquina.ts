/**
 * En Mac: la máquina Linux pequeña donde corre el motor de Puzel (con Lima, que viene dentro del programa).
 * Se crea una sola vez; después se enciende al abrir Puzel y se apaga al cerrarlo.
 */
import { execFile, spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { MAQUINA, type Lima } from './sistema'
import { texto, type Idioma } from './textos'

/** Debian 13, la imagen oficial para la nube, con su huella: Lima no arranca otra. Debian deja encerrar sin cambiar nada. */
export const IMAGENES = {
  x86_64: ['https://cloud.debian.org/images/cloud/trixie/20261130-2678/debian-13-genericcloud-amd64-20261130-2678.qcow2', 'sha512:f5bb8e84eb2b99de53f38b2cfaad68364bdcebace3007235c367678f03b628d18b09fc20ee214c25c85a6f3e6eb4cdb68fce9978337e8939ca1f35d76ecf8407'],
  aarch64: ['https://cloud.debian.org/images/cloud/trixie/20261130-2678/debian-13-genericcloud-arm64-20261130-2678.qcow2', 'sha512:8254d49dc756d25f7b0f4cf867eeef535882603734e8db258670da42e29cc58dc0c0b72792ae4be26a64aa75d9be80c608cba7e5928822f36394ea2b5ae7a050'],
} as const
/** Lo que se le dice a la persona antes de crearla. */
export const TAMANO = { baja: '400 MB', ocupa: '4 GB', memoria: '4 GB' }
/** Lo que el navegador de pruebas necesita, más git. Los nombres que esta versión de Debian no tenga se saltan. */
const PAQUETES = 'git ca-certificates curl libnss3 libnspr4 libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2 fonts-liberation'
/** Lo que nunca se comparte con la máquina, aunque se pida: las carpetas escondidas (llaves, cuentas, configuración, la máquina misma) y las del sistema. */
const PRIVADAS = /^(\..*|Library|Applications)$/
/**
 * Una carpeta que la persona abrió y que se puede compartir con la máquina, con escritura. Tiene que estar dentro de su
 * carpeta personal, pero no ser la carpeta personal entera ni una de las privadas. Sin comillas ni saltos (va en el YAML).
 */
export function compartible(p: string, casa: string): boolean {
  if (!p.startsWith(`${casa}/`) || /["\\\n\r\0]/.test(p)) return false
  const partes = p.slice(casa.length + 1).split('/').filter(Boolean)
  return partes.length > 0 && !partes.some((x) => x === '..' || x === '.') && !PRIVADAS.test(partes[0]!)
}
/**
 * Sin carpetas compartidas, la máquina no ve nada de tu Mac: tus apps viven en su propio disco. Solo las carpetas que
 * abres en Puzel se comparten, cada una con escritura y con la misma ruta. Tu carpeta personal entera, nunca.
 */
export function yamlMaquina(carpetas: string[] = [], casa = ''): string {
  const img = Object.entries(IMAGENES).map(([arch, [url, huella]]) => `  - location: "${url}"\n    arch: "${arch}"\n    digest: "${huella}"`).join('\n')
  return `# La máquina de Puzel. La crea el programa; si la borras, la vuelve a crear la próxima vez.
minimumLimaVersion: 2.3.0
vmType: vz
images:
${img}
cpus: 2
memory: 4GiB
disk: 40GiB
# solo las carpetas que abriste en Puzel; nada más de tu Mac
mounts:${montajes(carpetas, casa)}
containerd:
  system: false
  user: false
provision:
  - mode: system
    script: |
      #!/bin/bash
      set -eu
      export DEBIAN_FRONTEND=noninteractive
      test -e /var/lib/puzel-listo && exit 0
      apt-get update -q
      apt-get install -yq --no-install-recommends $(for p in ${PAQUETES}; do apt-cache show "$p" > /dev/null 2>&1 && echo "$p"; done)
      touch /var/lib/puzel-listo
`
}
const montajes = (carpetas: string[], casa: string) => {
  const ok = carpetas.filter((c) => compartible(c, casa))
  return ok.length ? ok.map((c) => `\n  - location: "${c}"\n    writable: true`).join('') : ' []'
}
/** Las carpetas que la persona ya compartió (se guardan junto a la configuración de Puzel). */
export const compartidas = (archivo: string): string[] => {
  try {
    const x = JSON.parse(readFileSync(archivo, 'utf8')) as unknown
    return Array.isArray(x) ? x.filter((c): c is string => typeof c === 'string') : []
  } catch {
    return []
  }
}
const env = (l: Lima) => ({ ...process.env, LIMA_HOME: l.home })
const lima = (l: Lima, args: string[], tope = 60_000) => new Promise<string>((ok, mal) => execFile(l.limactl, args, { env: env(l), timeout: tope, maxBuffer: 4e6, encoding: 'utf8' }, (e, out, err) => (e ? mal(new Error(String(err || e.message).trim().split('\n').slice(-2).join(' '))) : ok(out))))
export type Estado = 'falta' | 'apagada' | 'encendida'
export async function estado(l: Lima): Promise<Estado> {
  const t = await lima(l, ['list', '--json']).catch(() => '')
  const m = t.split('\n').map((x) => { try { return JSON.parse(x) as { name?: string; status?: string } } catch { return null } }).find((x) => x?.name === MAQUINA)
  return !m ? 'falta' : m.status === 'Running' ? 'encendida' : 'apagada'
}
/** Lo que va diciendo Lima, en palabras simples. */
export function queHace(linea: string, idioma: Idioma = 'es'): string | null {
  if (/download|Downloading/i.test(linea)) return texto(idioma, 'maquina.bajando')
  if (/Starting the instance|Starting|booting/i.test(linea)) return texto(idioma, 'maquina.encendiendo')
  if (/provision|cloud-init/i.test(linea)) return texto(idioma, 'maquina.instalando')
  if (/READY/.test(linea)) return texto(idioma, 'maquina.listo')
  return null
}
/** Crea la máquina (la primera vez) o la enciende. Avisa en simple qué está haciendo. */
export function encender(l: Lima, yaml: string, avisa: (t: string) => void = () => {}, casa = '', idioma: Idioma = 'es'): Promise<void> {
  return estado(l).then((e) => {
    if (e === 'encendida') return
    mkdirSync(l.home, { recursive: true })
    if (e === 'falta') (mkdirSync(dirname(yaml), { recursive: true }), writeFileSync(yaml, yamlMaquina(compartidas(join(dirname(yaml), 'carpetas.json')), casa)))
    const args = e === 'falta' ? ['start', `--name=${MAQUINA}`, '--tty=false', yaml] : ['start', '--tty=false', MAQUINA]
    return new Promise<void>((ok, mal) => {
      const h = spawn(l.limactl, args, { env: env(l), stdio: ['ignore', 'pipe', 'pipe'] })
      let ultimo = ''
      const lee = (b: Buffer) => {
        for (const x of String(b).split('\n').filter(Boolean)) {
          ultimo = x
          const t = queHace(x, idioma)
          if (t) avisa(t)
        }
      }
      h.stdout.on('data', lee)
      h.stderr.on('data', lee)
      const reloj = setTimeout(() => h.kill(), 30 * 60_000)
      h.on('error', mal)
      h.on('close', (c) => {
        clearTimeout(reloj)
        if (c === 0) return ok()
        mal(new Error(/Virtualization|vz/i.test(ultimo) ? texto(idioma, 'maquina.sin_virtualizacion') : /space/i.test(ultimo) ? texto(idioma, 'comun.sin_espacio') : texto(idioma, 'maquina.no_pude_preparar', { x: ultimo.replace(/^time="[^"]*" level=\w+ msg=/, '').slice(0, 300) })))
      })
    })
  })
}
/**
 * Comparte una carpeta más con la máquina. Lima solo suma carpetas con la máquina apagada: se apaga, se cambia y se
 * vuelve a encender (unos segundos). El motor se cae con ella; quien llama lo vuelve a partir.
 */
export async function compartir(l: Lima, yaml: string, carpeta: string, casa: string, avisa: (t: string) => void = () => {}, idioma: Idioma = 'es'): Promise<void> {
  if (!compartible(carpeta, casa)) throw new Error(texto(idioma, 'comun.carpeta_no_abierta'))
  const archivo = join(dirname(yaml), 'carpetas.json')
  const todas = [...new Set([...compartidas(archivo), carpeta])].filter((c) => compartible(c, casa))
  mkdirSync(dirname(yaml), { recursive: true })
  writeFileSync(archivo, JSON.stringify(todas))
  if ((await estado(l)) === 'falta') return
  avisa(texto(idioma, 'maquina.reiniciando'))
  await lima(l, ['stop', MAQUINA], 120_000)
  await lima(l, ['edit', '--tty=false', '--set', `.mounts = ${JSON.stringify(todas.map((c) => ({ location: c, writable: true })))}`, MAQUINA], 60_000)
  await encender(l, yaml, avisa, casa, idioma)
}
/** Al cerrar Puzel: la máquina se apaga sola unos segundos después, cuando el motor ya guardó todo. */
export const apagar = (l: Lima) => spawn('/bin/sh', ['-c', 'sleep 8; exec "$0" stop "$1"', l.limactl, MAQUINA], { env: env(l), detached: true, stdio: 'ignore' }).unref()
