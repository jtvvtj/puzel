/**
 * Electrónica y firmware: las reglas de docs/reglas/electronica.md que se miden SOLO leyendo archivos (sin compilar,
 * sin simuladores, sin tocar la placa). Pines (con tablas por chip), bucle e interrupciones, perro guardián, red,
 * claves y actualizaciones por aire. Lo que no se ve así queda «sin medir» con su motivo.
 */
import type { ReglaPerfil } from '../tipos'
import { buscar, constructor, fuentes, funcionesC, hay, leer, listar, lugar, type Fuente, type Funcion, type Visto } from './codigo'

const IDF = (chip: string, p: string) => `https://docs.espressif.com/projects/esp-idf/en/stable/${chip}/api-reference/${p}`
const ETSI = 'https://www.etsi.org/deliver/etsi_en/303600_303699/303645/03.01.03_60/en_303645v030103p.pdf'
const ARDUINO_ISR = 'https://docs.arduino.cc/language-reference/en/functions/external-interrupts/attachInterrupt/'
export const META_EL = {
  'EL-COMP-3': { regla: 'Plataforma y bibliotecas con versión fija', porque: 'Sin versión fija, el mismo proyecto deja de compilar el mes siguiente.', enlace: 'https://docs.platformio.org/en/latest/projectconf/sections/env/options/platform/platform.html' },
  'EL-PIN-1': { regla: 'Ningún pin hace dos cosas', porque: 'Un relé y un sensor en el mismo pin se portan raro o queman una pieza.', enlace: 'https://github.com/MarlinFirmware/Marlin/tree/bugfix-2.1.x/.github/workflows' },
  'EL-PIN-2': { regla: 'No usa pines reservados del chip', porque: 'En el ESP32, los pines de la memoria flash dejan el aparato sin arrancar.', enlace: IDF('esp32', 'peripherals/gpio.html') },
  'EL-PIN-3': { regla: 'Los pines de solo entrada no se usan como salida', porque: 'Esos pines no pueden encender nada ni tienen resistencia interna.', enlace: IDF('esp32', 'peripherals/gpio.html') },
  'EL-PIN-4': { regla: 'La lectura analógica no usa el ADC2 junto con el WiFi', porque: 'En el ESP32 el ADC2 marca basura mientras el WiFi está encendido.', enlace: IDF('esp32', 'peripherals/adc_oneshot.html') },
  'EL-PIN-5': { regla: 'Dos aparatos del mismo bus I²C no comparten dirección', porque: 'Si dos responden a la misma dirección, ninguno funciona bien.', enlace: 'https://www.nxp.com/docs/en/user-guide/UM10204.pdf' },
  'EL-BUCLE-1': { regla: 'El bucle principal no se queda esperando', porque: 'Mientras espera no lee botones ni atiende el WiFi, y el perro guardián lo reinicia.', enlace: 'https://docs.arduino.cc/built-in-examples/digital/BlinkWithoutDelay/' },
  'EL-BUCLE-2': { regla: 'Las cuentas de tiempo sobreviven a la vuelta del reloj', porque: 'A los 49,7 días millis() vuelve a cero y la acción se dispara sola o nunca.', enlace: 'https://github.com/meshtastic/firmware' },
  'EL-ISR-1': { regla: 'Las interrupciones son cortas', porque: 'Dentro de una interrupción, delay() no funciona y lo que se manda por Serial se pierde.', enlace: ARDUINO_ISR },
  'EL-ISR-2': { regla: 'Lo que comparte una interrupción con el bucle es «volatile»', porque: 'Sin eso el compilador «optimiza» y el bucle nunca ve el cambio.', enlace: ARDUINO_ISR },
  'EL-ISR-3': { regla: 'Una interrupción marcada para IRAM solo llama código en IRAM', porque: 'Mientras se escribe la flash, una interrupción que lee la flash reinicia el chip.', enlace: IDF('esp32', 'system/intr_alloc.html') },
  'EL-WDT-1': { regla: 'Hay perro guardián encendido', porque: 'Sin él, un cuelgue dura hasta que alguien desenchufe el aparato.', enlace: IDF('esp32', 'system/wdts.html') },
  'EL-WDT-2': { regla: 'El perro guardián se alimenta desde el trabajo real', porque: 'Si se alimenta desde un temporizador, sigue contento aunque el programa esté colgado.', enlace: IDF('esp32', 'system/wdts.html') },
  'EL-ARR-2': { regla: 'Si se reinicia muchas veces seguidas, entra en modo seguro', porque: 'Sin eso, una configuración mala obliga a ir con un cable a cada aparato.', enlace: 'https://esphome.io/components/safe_mode/' },
  'EL-ARR-3': { regla: 'Anota por qué se reinició', porque: 'Sin eso, «se reinicia a veces» es imposible de investigar.', enlace: IDF('esp32', 'system/misc_system_api.html') },
  'EL-ENER-1': { regla: 'Con batería, duerme cuando no trabaja', porque: 'Un ESP32 despierto con WiFi agota las pilas en días.', enlace: IDF('esp32', 'system/sleep_modes.html') },
  'EL-ENER-2': { regla: 'Antes de dormir apaga el WiFi', porque: 'Dormir con la radio encendida gasta casi lo mismo que estar despierto.', enlace: IDF('esp32', 'system/sleep_modes.html') },
  'EL-RED-3': { regla: 'La red de configuración del aparato tiene clave', porque: 'Una red abierta deja que cualquiera cambie la configuración del aparato.', enlace: 'https://esphome.io/components/wifi/' },
  'EL-RED-4': { regla: 'Las conexiones usan TLS y revisan el certificado', porque: 'Sin eso, cualquiera en la red ve o cambia lo que manda el aparato.', enlace: ETSI },
  'EL-RED-6': { regla: 'No deja abiertas puertas de depuración (telnet, consola web)', porque: 'Cada puerta abierta «por si acaso» es una entrada para un ataque.', enlace: ETSI },
  'EL-CLAVE-1': { regla: 'La clave del WiFi y otras claves no están en el código', porque: 'Al subirlo a GitHub se publica la clave del WiFi de la casa.', enlace: 'https://esphome.io/guides/faq/#tips-for-using-esphome' },
  'EL-CLAVE-2': { regla: 'Sin contraseña universal (admin, 12345678…)', porque: 'Las contraseñas de fábrica son la puerta de entrada de las redes de aparatos secuestrados.', enlace: ETSI },
  'EL-OTA-1': { regla: 'La actualización por aire pide clave o firma', porque: 'Sin eso, cualquiera en la red le carga su propio programa.', enlace: IDF('esp32', 'system/ota.html') },
  'EL-OTA-2': { regla: 'Una actualización mala vuelve sola a la anterior', porque: 'Es la diferencia entre «falló la actualización» y «hay que ir a cada aparato».', enlace: IDF('esp32', 'system/ota.html#app-rollback') },
  'EL-OTA-4': { regla: '(Productos) No acepta versiones viejas con fallas', porque: 'Evita que alguien vuelva a cargar una versión con una falla conocida.', enlace: IDF('esp32', 'system/ota.html#anti-rollback') },
  'EL-OTA-5': { regla: 'Dice cómo avisar fallas y hasta cuándo habrá actualizaciones', porque: 'Quien compra el aparato necesita saber si va a recibir arreglos.', enlace: ETSI },
  'EL-PRU-1': { regla: 'Tiene pruebas que corren en el computador', porque: 'Así se comprueba en segundos lo que antes pedía grabar la placa.', enlace: 'https://docs.platformio.org/en/latest/advanced/unit-testing/index.html' },
  'EL-PRU-8': { regla: 'El README dice placa, cómo compilar, cómo grabar y cómo conectar', porque: 'Sin eso nadie más puede armar el aparato.', enlace: 'https://www.bestpractices.dev/es/criteria/0#0.documentation_basics' },
  'EL-KICAD-4': { regla: 'Las bibliotecas del circuito están dentro del proyecto', porque: 'Si apuntan al computador de otra persona, el circuito no abre en otro lado.', enlace: 'https://docs.kicad.org/9.0/en/eeschema/eeschema.html#symbol-library-table' },
}
const r = constructor(META_EL)

// ---------------------------------------------------------------- chips y sus pines

export type Chip = 'esp32' | 'esp32s3' | 'esp32c3' | 'rp2040' | 'avr'
const rango = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
export const CHIPS: Record<Chip, { nombre: string; validos: (n: number) => boolean; reservados: number[]; conPsram: number[]; soloEntrada: number[]; adc2: number[] }> = {
  // ESP-IDF, GPIO del ESP32: 6-11 van a la flash; 16-17 a la PSRAM en los módulos WROVER; 34-39 solo entrada; ADC2 = 0,2,4,12-15,25-27
  esp32: { nombre: 'ESP32', validos: (n) => n >= 0 && n <= 39 && ![20, 24, 28, 29, 30, 31].includes(n), reservados: rango(6, 11), conPsram: [16, 17], soloEntrada: rango(34, 39), adc2: [0, 2, 4, 12, 13, 14, 15, 25, 26, 27] },
  // ESP32-S3: 26-32 van a la flash (SPI0/1); con PSRAM octal también 33-37; ADC2 = GPIO11-20
  esp32s3: { nombre: 'ESP32-S3', validos: (n) => (n >= 0 && n <= 21) || (n >= 26 && n <= 48), reservados: rango(26, 32), conPsram: rango(33, 37), soloEntrada: [], adc2: rango(11, 20) },
  // ESP32-C3: 12-17 van a la flash; ADC2 = GPIO5 (Espressif no lo recomienda)
  esp32c3: { nombre: 'ESP32-C3', validos: (n) => n >= 0 && n <= 21, reservados: rango(12, 17), conPsram: [], soloEntrada: [], adc2: [5] },
  // Raspberry Pi Pico: GPIO23 (fuente), 24 (VBUS) y 29 (VSYS) se usan dentro de la placa
  rp2040: { nombre: 'RP2040 (Pico)', validos: (n) => n >= 0 && n <= 29, reservados: [23, 24, 29], conPsram: [], soloEntrada: [], adc2: [] },
  // ATmega328P (Uno/Nano): A6 y A7 del Nano (20 y 21) son solo analógicos de entrada
  avr: { nombre: 'AVR (Arduino Uno/Nano)', validos: (n) => n >= 0 && n <= 21, reservados: [], conPsram: [], soloEntrada: [20, 21], adc2: [] },
}

interface Proyecto {
  dir: string
  lista: string[]
  c: Fuente[]
  yaml: Fuente[]
  sdk: string
  pio: string
  readme: string
  chip: Chip | null
  psram: boolean
  funcs: Funcion[]
}

export function chipDe(textos: { pio: string; sdk: string; yaml: string; c: string }): Chip | null {
  const t = `${textos.pio}\n${textos.yaml}`
  const target = /CONFIG_IDF_TARGET="(\w+)"/.exec(textos.sdk)?.[1]
  if (target === 'esp32' || target === 'esp32s3' || target === 'esp32c3') return target
  if (/esp32-?s3|variant:\s*esp32s3/i.test(t)) return 'esp32s3'
  if (/esp32-?c3|variant:\s*esp32c3/i.test(t)) return 'esp32c3'
  if (/rp2040|rpipico|\bpico\b|raspberrypi/i.test(t)) return 'rp2040'
  if (/\bboard\s*[:=]\s*(esp32|esp-wrover|esp32dev|nodemcu-32s|lolin32|wemos_d1_mini32|ttgo|heltec_wifi)/i.test(t) || /^esp32:/m.test(textos.yaml) || /platform\s*=\s*espressif32/.test(t)) return 'esp32'
  if (/atmelavr|\bboard\s*=\s*(uno|nano|nanoatmega328|megaatmega2560|pro16MHzatmega328)/i.test(t) || /#include\s*<avr\//.test(textos.c)) return 'avr'
  return null
}

function proyecto(dir: string): Proyecto {
  const lista = listar(dir)
  const c = fuentes(dir, /\.(ino|c|cc|cpp|cxx|h|hpp)$/i, lista)
  const yaml = fuentes(dir, /\.ya?ml$/i, lista).filter((f) => /^\s*esphome\s*:/m.test(f.texto))
  const sdk = lista.filter((f) => /(^|\/)(sdkconfig(\.defaults[\w.]*)?|prj\.conf)$/.test(f)).map((f) => leer(dir, f) ?? '').join('\n')
  const pioTodo = leer(dir, 'platformio.ini') ?? ''
  // con varios entornos, el chip es el del entorno por defecto (o el primero)
  const secciones = [...pioTodo.matchAll(/^\[([^\]]+)\]\s*$/gm)].map((m, i, xs) => ({ n: m[1]!.trim(), t: pioTodo.slice(m.index!, xs[i + 1]?.index ?? pioTodo.length) }))
  const envs = secciones.filter((x) => x.n.startsWith('env:'))
  const porDefecto = /^\s*default_envs\s*=\s*([\w-]+)/m.exec(pioTodo)?.[1]
  const elegido = envs.find((x) => x.n === `env:${porDefecto}`) ?? envs[0]
  const pio = envs.length > 1 ? `${secciones.filter((x) => x.n === 'env' || x.n === 'platformio').map((x) => x.t).join('\n')}\n${elegido!.t}` : pioTodo
  const readme = leer(dir, lista.find((f) => /^readme(\.\w+)?$/i.test(f)) ?? 'README.md') ?? ''
  const chip = chipDe({ pio, sdk, yaml: yaml.map((y) => y.texto).join('\n'), c: c.map((x) => x.limpio).join('\n').slice(0, 2_000_000) })
  const psram = /wrover|psram|BOARD_HAS_PSRAM|CONFIG_SPIRAM=y|opi|octal/i.test(`${pio}\n${sdk}\n${yaml.map((y) => y.texto).join('\n')}`)
  return { dir, lista, c, yaml, sdk, pio: pioTodo, readme, chip, psram, funcs: funcionesC(c) }
}

// ---------------------------------------------------------------- pines vistos en el código

interface Pin {
  n: number
  nombre: string
  donde: string
  salida?: boolean
  analogico?: boolean
}
const PIN_NOMBRE = /pin|gpio|led|relay|rele|button|boton|btn|sensor|buzzer|servo/i
const BUS = /SDA|SCL|MOSI|MISO|SCK|CLK|_CS\b|CS_|SPI|I2C|WIRE|UART|SERIAL/i
/** Constantes con nombre de pin: nombre → número, en todo el proyecto y además por archivo (las que no van dentro de #if). */
function constantes(fs: Fuente[]) {
  const todas = new Map<string, number>()
  const porArchivo: { archivo: string; nombre: string; n: number; linea: number }[] = []
  const re = /^[ \t]*(?:#define[ \t]+(\w+)[ \t]+\(?(?:GPIO_NUM_|GPIO)?(\d+)\)?[ \t]*$|(?:static[ \t]+)?(?:const(?:expr)?[ \t]+)(?:unsigned[ \t]+)?(?:int|uint8_t|uint16_t|int8_t|byte|short|gpio_num_t|pin_size_t|auto)[ \t]+(\w+)[ \t]*(?:=|\{)[ \t]*(?:GPIO_NUM_|GPIO)?(\d+)\b)/gm
  for (const f of fs) {
    const ls = f.limpio.split('\n')
    let prof = 0
    const enIf: boolean[] = []
    const prof0: number[] = []
    ls.forEach((l, i) => {
      const guarda = /^\s*#\s*ifndef\s+(\w+)/.exec(l)
      if (guarda && new RegExp(`^\\s*#\\s*define\\s+${guarda[1]}\\b`).test(ls[i + 1] ?? '')) enIf.push(false)
      else if (/^\s*#\s*if/.test(l)) {
        enIf.push(true)
        prof++
      } else if (/^\s*#\s*endif/.test(l) && enIf.pop()) prof--
      prof0[i] = prof
    })
    for (const m of f.limpio.matchAll(re)) {
      const nombre = (m[1] ?? m[3])!
      const n = Number(m[2] ?? m[4])
      if (!PIN_NOMBRE.test(nombre) || /COUNT|NUM_|MAX|MIN|SIZE|DELAY|TIME|BAUD|ADDR|LEN|CHANNEL|FREQ/i.test(nombre.replace(/^GPIO_NUM_/, ''))) continue
      todas.set(nombre, n)
      const linea = f.limpio.slice(0, m.index).split('\n').length
      if (!prof0[linea - 1]) porArchivo.push({ archivo: f.archivo, nombre, n, linea })
    }
  }
  return { todas, porArchivo }
}
function numero(arg: string, cs: Map<string, number>, chip: Chip | null): number | null {
  const a = arg.trim().replace(/^\(|\)$/g, '')
  if (/^\d+$/.test(a)) return Number(a)
  const g = /^(?:GPIO_NUM_|GPIO)(\d+)$/.exec(a)
  if (g) return Number(g[1])
  const an = /^A(\d)$/.exec(a)
  if (an && chip === 'avr') return 14 + Number(an[1])
  return cs.get(a) ?? null
}
function pinesUsados(p: Proyecto): Pin[] {
  const { todas } = constantes(p.c)
  const fuera: Pin[] = []
  for (const [nombre, n] of todas) fuera.push({ n, nombre, donde: nombre })
  const llamadas: [RegExp, Partial<Pin>][] = [
    [/\bpinMode\s*\(\s*([\w()]+)\s*,\s*(OUTPUT|INPUT_PULLUP|INPUT_PULLDOWN|INPUT)\b/g, {}],
    [/\b(?:digitalWrite|analogWrite|ledcAttachPin|ledcAttach)\s*\(\s*([\w()]+)/g, { salida: true }],
    [/\banalogRead(?:Milli[Vv]olts)?\s*\(\s*([\w()]+)/g, { analogico: true }],
    [/\bgpio_set_direction\s*\(\s*([\w()]+)\s*,\s*GPIO_MODE_(?:INPUT_)?OUTPUT/g, { salida: true }],
    [/\bgpio_(?:pullup|pulldown)_en\s*\(\s*([\w()]+)/g, { salida: true }],
    [/\b(GPIO_NUM_\d+)\b/g, {}],
    [/\b(?:digitalRead|attachInterrupt\s*\(\s*digitalPinToInterrupt)\s*\(\s*([\w()]+)/g, {}],
  ]
  for (const f of p.c)
    for (const [re, extra] of llamadas)
      for (const m of f.limpio.matchAll(re)) {
        const n = numero(m[1]!, todas, p.chip)
        if (n == null) continue
        const salida = extra.salida || /OUTPUT|PULL/.test(m[2] ?? '')
        fuera.push({ n, nombre: m[1]!, donde: `${f.archivo}, renglón ${f.limpio.slice(0, m.index).split('\n').length}`, salida, analogico: extra.analogico })
      }
  for (const y of p.yaml) {
    let arriba = ''
    let plataforma = ''
    y.limpio.split('\n').forEach((l, i) => {
      const k = /^([a-z_]+):/.exec(l)
      if (k) arriba = k[1]!
      const pl = /platform:\s*(\w+)/.exec(l)
      if (pl) plataforma = pl[1]!
      const m = /^\s*-?\s*(?:pin|number|[a-z_]+_pin|sda|scl):\s*(?:GPIO)?(\d+)\b/.exec(l)
      if (!m) return
      fuera.push({ n: Number(m[1]), nombre: `${arriba}${plataforma ? `/${plataforma}` : ''}`, donde: `${y.archivo}, renglón ${i + 1}`, salida: ['output', 'switch', 'light'].includes(arriba), analogico: plataforma === 'adc' })
    })
  }
  return fuera
}

// ---------------------------------------------------------------- reglas

function comp3(p: Proyecto): ReglaPerfil {
  const malos: string[] = []
  const vistos: string[] = []
  if (p.pio) {
    vistos.push('platformio.ini')
    p.pio.split('\n').forEach((l, i) => {
      const pl = /^\s*platform\s*=\s*(\S+)/.exec(l)
      if (pl && pl[1] !== 'native' && !/@\s*\d|#v?\d|\/releases\/download\//.test(pl[1]!)) malos.push(`platformio.ini, renglón ${i + 1}: «${pl[1]}» sin versión`)
    })
    const libs = /^\s*lib_deps\s*=([\s\S]*?)(?=^\s*\[|^\s*\w+\s*=|$(?![\s\S]))/m.exec(p.pio)?.[1] ?? ''
    for (const d of libs.split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith(';') && !x.startsWith('#') && !x.startsWith('$'))) {
      if (/^(https?|git)[:+]/.test(d) ? !/#[\w.-]+$/.test(d) || /#(main|master|develop|dev)$/.test(d) : !/@\s*[=~]?\s*\d+\.\d+/.test(d) || /@\s*\^/.test(d)) malos.push(`lib_deps: «${d}» sin versión exacta`)
    }
  }
  const comp = p.lista.filter((f) => /(^|\/)idf_component\.yml$/.test(f))
  for (const f of comp) {
    vistos.push(f)
    if (p.lista.some((x) => /(^|\/)dependencies\.lock$/.test(x))) continue
    const t = leer(p.dir, f) ?? ''
    for (const m of t.matchAll(/^\s+([\w/.-]+):\s*(?:"?\*"?|\n\s+version:\s*"?\*"?)\s*$/gm)) malos.push(`${f}: «${m[1]}» acepta cualquier versión`)
  }
  for (const f of p.lista.filter((x) => /(^|\/)west\.yml$/.test(x))) {
    vistos.push(f)
    for (const m of (leer(p.dir, f) ?? '').matchAll(/revision:\s*(main|master|develop)\b/g)) malos.push(`${f}: revisión «${m[1]}» (una rama, no una versión)`)
  }
  for (const y of p.yaml)
    for (const m of y.limpio.matchAll(/^\s+ref:\s*(main|master|dev)\s*$/gm)) {
      vistos.push(y.archivo)
      malos.push(`${y.archivo}: componente externo en la rama «${m[1]}»`)
    }
  if (!vistos.length) return r('EL-COMP-3', 'sin-medir', 'No encontré platformio.ini, idf_component.yml ni west.yml donde fijar versiones.')
  return malos.length ? r('EL-COMP-3', 'falta', 'Hay plataformas o bibliotecas sin versión exacta. Escribe la versión (por ejemplo «platform = espressif32@6.9.0» y «autor/biblioteca@1.2.3»).', malos) : r('EL-COMP-3', 'cumple', 'La plataforma y las bibliotecas tienen versión fija.')
}

function pin1(p: Proyecto): ReglaPerfil {
  const { porArchivo } = constantes(p.c)
  const malos: string[] = []
  const grupos = new Map<string, typeof porArchivo>()
  for (const x of porArchivo) {
    if (x.n < 0) continue
    const k = `${x.archivo}#${x.n}`
    grupos.set(k, [...(grupos.get(k) ?? []), x])
  }
  for (const g of grupos.values()) {
    const nombres = [...new Set(g.map((x) => x.nombre))]
    if (nombres.length < 2) continue
    if (nombres.every((n) => BUS.test(n))) continue
    malos.push(`${g[0]!.archivo}: el pin ${g[0]!.n} es ${nombres.join(' y ')}`)
  }
  for (const y of p.yaml) {
    const usos = new Map<number, string[]>()
    y.limpio.split('\n').forEach((l, i) => {
      const m = /^\s*-?\s*(?:pin|number|[a-z_]+_pin):\s*(?:GPIO)?(\d+)\b/.exec(l)
      if (!m) return
      const cerca = y.limpio.split('\n').slice(i, i + 4).join('\n')
      if (/allow_other_uses:\s*true/.test(cerca)) return
      usos.set(Number(m[1]), [...(usos.get(Number(m[1])) ?? []), `renglón ${i + 1}`])
    })
    for (const [n, ds] of usos) if (ds.length > 1) malos.push(`${y.archivo}: el GPIO${n} se usa en ${ds.join(', ')}`)
  }
  if (!porArchivo.length && !p.yaml.length) return r('EL-PIN-1', 'sin-medir', 'No encontré pines con nombre (#define …_PIN o la configuración de ESPHome).')
  return malos.length ? r('EL-PIN-1', 'falta', 'Hay pines asignados a dos cosas distintas. Si es a propósito (un bus compartido), déjalo escrito; si no, mueve una al otro pin libre.', malos) : r('EL-PIN-1', 'cumple', 'Cada pin tiene una sola función.')
}

function sinChip(id: string, p: Proyecto) {
  return r(id, 'sin-medir', p.chip ? '' : 'No sé qué chip usa (dilo en platformio.ini, sdkconfig o la configuración de ESPHome).')
}
function pin2(p: Proyecto, pins: Pin[]): ReglaPerfil {
  if (!p.chip) return sinChip('EL-PIN-2', p)
  const c = CHIPS[p.chip]
  const reservados = new Set([...c.reservados, ...(p.psram ? c.conPsram : [])])
  const malos = pins.filter((x) => reservados.has(x.n) || !c.validos(x.n)).map((x) => `${x.donde}: GPIO${x.n} ${c.validos(x.n) ? 'está reservado' : 'no existe'} en el ${c.nombre}${reservados.has(x.n) && c.conPsram.includes(x.n) ? ' (lo usa la PSRAM)' : ''}`)
  if (!pins.length) return r('EL-PIN-2', 'sin-medir', 'No encontré qué pines usa.')
  return malos.length ? r('EL-PIN-2', 'falta', `Usa pines reservados o que no existen en el ${c.nombre}. Muévelos a pines libres.`, malos) : r('EL-PIN-2', 'cumple', `Ningún pin reservado del ${c.nombre} (revisé ${new Set(pins.map((x) => x.n)).size}).`)
}
function pin3(p: Proyecto, pins: Pin[]): ReglaPerfil {
  if (!p.chip) return sinChip('EL-PIN-3', p)
  const c = CHIPS[p.chip]
  if (!c.soloEntrada.length) return r('EL-PIN-3', 'sin-medir', `El ${c.nombre} no tiene pines de solo entrada.`)
  const malos = pins.filter((x) => x.salida && c.soloEntrada.includes(x.n)).map((x) => `${x.donde}: GPIO${x.n} es solo de entrada`)
  return malos.length ? r('EL-PIN-3', 'falta', 'Usa como salida (o con resistencia interna) un pin que solo sirve para leer.', malos) : r('EL-PIN-3', 'cumple', 'Los pines de solo entrada se usan solo para leer.')
}
function pin4(p: Proyecto, pins: Pin[]): ReglaPerfil {
  if (!p.chip) return sinChip('EL-PIN-4', p)
  const c = CHIPS[p.chip]
  if (!c.adc2.length) return r('EL-PIN-4', 'sin-medir', `El ${c.nombre} no tiene el problema del ADC2.`)
  const wifi = hay(p.c, /\bWiFi\.(begin|mode|softAP)|esp_wifi_(init|start)|WiFiManager/) || p.yaml.some((y) => /^wifi:/m.test(y.limpio))
  if (!wifi) return r('EL-PIN-4', 'cumple', 'No usa WiFi, así que el ADC2 funciona bien.')
  const malos = [
    ...pins.filter((x) => x.analogico && c.adc2.includes(x.n)).map((x) => `${x.donde}: lee el GPIO${x.n} (ADC2) con el WiFi encendido`),
    ...buscar(p.c, /\badc2_get_raw\b|ADC_UNIT_2\b/).map((v) => `${lugar(v)}: usa el ADC2 con el WiFi encendido`),
  ]
  return malos.length ? r('EL-PIN-4', 'falta', 'Lee sensores analógicos por el ADC2 y además usa WiFi: esas lecturas salen malas. Usa un pin del ADC1.', malos) : r('EL-PIN-4', 'cumple', 'Las lecturas analógicas usan el ADC1, compatible con el WiFi.')
}
function pin5(p: Proyecto): ReglaPerfil {
  const dirs: { dir: string; quien: string; donde: string }[] = []
  for (const f of p.c)
    for (const m of f.limpio.matchAll(/^\s*#define\s+(\w*ADDR\w*)\s+\(?(0x[0-9a-f]{2})\)?\s*$|(?:const(?:expr)?\s+)\w+\s+(\w*ADDR\w*)\s*=\s*(0x[0-9a-f]{2})\b/gim)) dirs.push({ dir: (m[2] ?? m[4])!.toLowerCase(), quien: (m[1] ?? m[3])!, donde: `${f.archivo}, renglón ${f.limpio.slice(0, m.index).split('\n').length}` })
  for (const y of p.yaml) {
    let arriba = ''
    y.limpio.split('\n').forEach((l, i) => {
      const k = /^\s*-\s*platform:\s*(\w+)|^([a-z_]+):/.exec(l)
      if (k) arriba = k[1] ?? k[2]!
      const m = /^\s*address:\s*(0x[0-9a-f]{2})\b/i.exec(l)
      if (m) dirs.push({ dir: m[1]!.toLowerCase(), quien: arriba, donde: `${y.archivo}, renglón ${i + 1}` })
    })
  }
  if (!dirs.length) return r('EL-PIN-5', 'sin-medir', 'No encontré direcciones I²C escritas (constantes …ADDR o «address:»).')
  const malos: string[] = []
  const por = new Map<string, typeof dirs>()
  for (const d of dirs) por.set(d.dir, [...(por.get(d.dir) ?? []), d])
  for (const [d, xs] of por) if (new Set(xs.map((x) => x.quien.toLowerCase())).size > 1) malos.push(`${d}: ${xs.map((x) => `${x.quien} (${x.donde})`).join(' y ')}`)
  return malos.length ? r('EL-PIN-5', 'falta', 'Dos aparatos distintos usan la misma dirección I²C. Si están en el mismo bus, cambia la dirección de uno (muchos tienen un pin para eso) o usa otro bus.', malos) : r('EL-PIN-5', 'cumple', `Las ${dirs.length} direcciones I²C escritas no se repiten entre aparatos.`)
}

function valor(arg: string, fs: Fuente[]): number | null {
  const a = arg.trim()
  if (/^\d+[uUlL]*$/.test(a)) return parseInt(a, 10)
  if (/^\d+\s*\*\s*\d+$/.test(a)) return a.split('*').map(Number).reduce((x, y) => x * y)
  for (const f of fs) {
    const m = new RegExp(`(?:#define\\s+${a}\\s+\\(?(\\d+)|\\b${a}\\s*=\\s*(\\d+)\\s*;)`).exec(f.limpio)
    if (m) return Number(m[1] ?? m[2])
  }
  return null
}
function bucle1(p: Proyecto): ReglaPerfil {
  const loops = p.funcs.filter((f) => f.nombre === 'loop' && /void/.test(f.antes))
  if (!loops.length) return r('EL-BUCLE-1', 'sin-medir', 'No es un programa con loop() de Arduino; las tareas de FreeRTOS esperan con vTaskDelay, que está bien.')
  const malos: string[] = []
  for (const l of loops) {
    for (const m of l.cuerpo.matchAll(/\bdelay\s*\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)) {
      const v = valor(m[1]!, p.c)
      if (v != null && v > 50) malos.push(`${l.archivo}, renglón ${l.linea + l.cuerpo.slice(0, m.index).split('\n').length - 1}: delay(${m[1]!.trim()}) espera ${v} ms`)
    }
    for (const m of l.cuerpo.matchAll(/\bwhile\s*\(([^()]*(?:\([^()]*\))*[^()]*)\)\s*(;|\{\s*\})/g))
      if (!/millis|micros|timeout|tiempo|intentos|tries|retry/i.test(m[1]!)) malos.push(`${l.archivo}, renglón ${l.linea + l.cuerpo.slice(0, m.index).split('\n').length - 1}: espera «while (${m[1]!.trim()})» sin límite de tiempo`)
  }
  return malos.length ? r('EL-BUCLE-1', 'falta', 'loop() se queda esperando. Usa millis() para hacer las cosas cada cierto tiempo (como en el ejemplo «BlinkWithoutDelay») y pon un tiempo máximo a cada espera.', malos) : r('EL-BUCLE-1', 'cumple', 'loop() no tiene esperas largas.')
}
function bucle2(p: Proyecto): ReglaPerfil {
  const usa = buscar(p.c, /\b(millis|micros)\s*\(\s*\)/)
  if (!usa.length) return r('EL-BUCLE-2', 'sin-medir', 'No usa millis() ni micros().')
  const malos = [...buscar(p.c, /\b(?:millis|micros)\s*\(\s*\)\s*(?:>=?|<=?)(?!=)/), ...buscar(p.c, /(?<![-+*/]\s*)\b\w+\s*(?:>=?|<=?)\s*(?:millis|micros)\s*\(\s*\)\s*(?![-+])/)].filter((v) => !/<<|>>/.test(v.texto))
  return malos.length ? r('EL-BUCLE-2', 'falta', 'Compara millis() directo con un plazo; a los 49 días el reloj vuelve a cero y falla. Escribe «millis() - inicio >= intervalo».', malos.map(lugar)) : r('EL-BUCLE-2', 'cumple', 'Las cuentas de tiempo restan antes de comparar, así sobreviven a la vuelta del reloj.')
}

function isrs(p: Proyecto): Funcion[] {
  const nombres = new Set<string>()
  for (const re of [/\battachInterrupt\s*\((?:[^,()]|\([^()]*\))+,\s*&?(\w+)/g, /\bgpio_isr_handler_add\s*\([^,]+,\s*&?(\w+)/g, /\btimerAttachInterrupt\s*\([^,]+,\s*&?(\w+)/g, /\besp_intr_alloc\s*\([^,]+,[^,]+,\s*&?(\w+)/g]) for (const f of p.c) for (const m of f.limpio.matchAll(re)) nombres.add(m[1]!)
  return p.funcs.filter((f) => nombres.has(f.nombre) || /IRAM_ATTR/.test(f.antes) || f.nombre === 'ISR')
}
function isr1(p: Proyecto, is: Funcion[]): ReglaPerfil {
  if (!is.length) return r('EL-ISR-1', 'sin-medir', 'No usa interrupciones.')
  const malos = is.flatMap((f) => {
    const m = /\bdelay\s*\(|\bSerial\d?\s*\.\s*print|\bprintf\s*\(|\bESP_LOG[EWIDV]\s*\(|\bmalloc\s*\(|\bnew\s+\w|\bString\s*[\w(]|\bwhile\s*\(|\bvTaskDelay\s*\(/.exec(f.cuerpo)
    return m ? [`${f.archivo}, renglón ${f.linea}: ${f.nombre}() usa «${m[0].replace(/\s*\($/, '')}»`] : []
  })
  return malos.length ? r('EL-ISR-1', 'falta', 'Una interrupción hace trabajo lento. Que solo anote lo que pasó en una variable y el bucle haga el resto.', malos) : r('EL-ISR-1', 'cumple', `Las ${is.length} interrupciones son cortas.`)
}
function isr2(p: Proyecto, is: Funcion[]): ReglaPerfil {
  if (!is.length) return r('EL-ISR-2', 'sin-medir', 'No usa interrupciones.')
  const globales = new Map<string, string>()
  for (const f of p.c)
    for (const m of f.limpio.matchAll(/^(?:static\s+)?(volatile\s+)?(?:std::atomic<\w+>|atomic_\w+|(?:unsigned\s+)?(?:int|long|bool|uint\d+_t|int\d+_t|byte|float|double|char|size_t|unsigned))\s+(\w+)\s*(?:=[^;]*)?;/gm)) globales.set(m[2]!, m[1] || /atomic/.test(m[0]) ? 'ok' : `${f.archivo}, renglón ${f.limpio.slice(0, m.index).split('\n').length}`)
  const malos: string[] = []
  for (const [n, d] of globales) {
    if (d === 'ok') continue
    const escribe = new RegExp(`(\\b${n}\\s*([-+|&^]?=(?!=)|\\+\\+|--))|((\\+\\+|--)\\s*${n}\\b)`)
    if (!is.some((f) => escribe.test(f.cuerpo))) continue
    const fuera = p.funcs.some((f) => !is.includes(f) && new RegExp(`\\b${n}\\b`).test(f.cuerpo))
    if (fuera) malos.push(`${d}: «${n}» cambia en una interrupción y no es volatile`)
  }
  return malos.length ? r('EL-ISR-2', 'falta', 'Variables que cambia una interrupción y lee el bucle, sin «volatile». Agrégalo a su declaración.', malos) : r('EL-ISR-2', 'cumple', 'Lo que comparten las interrupciones con el bucle es volatile.')
}
function isr3(p: Proyecto): ReglaPerfil {
  if (!hay(p.c, /ESP_INTR_FLAG_IRAM/)) return r('EL-ISR-3', 'sin-medir', 'No registra interrupciones para IRAM (ESP_INTR_FLAG_IRAM).')
  const nombres = new Set(buscar(p.c, /\b(?:gpio_isr_handler_add\s*\([^,]+|esp_intr_alloc\s*\([^,]+,[^,]+),\s*&?\w+/).map((v) => /&?(\w+)$/.exec(v.texto)![1]!))
  const malos: string[] = []
  for (const f of p.funcs.filter((x) => nombres.has(x.nombre))) {
    if (!/IRAM_ATTR/.test(f.antes)) malos.push(`${f.archivo}, renglón ${f.linea}: ${f.nombre}() no tiene IRAM_ATTR`)
    for (const g of p.funcs) if (g !== f && !/IRAM_ATTR|inline/.test(g.antes) && new RegExp(`\\b${g.nombre}\\s*\\(`).test(f.cuerpo)) malos.push(`${f.archivo}: ${f.nombre}() llama a ${g.nombre}(), que no está en IRAM`)
  }
  return malos.length ? r('EL-ISR-3', 'falta', 'Una interrupción marcada para IRAM usa código que vive en la flash. Marca esas funciones con IRAM_ATTR.', malos) : r('EL-ISR-3', 'cumple', 'Las interrupciones para IRAM y lo que llaman están en IRAM.')
}

function wdt1(p: Proyecto): ReglaPerfil {
  if (p.yaml.length && !p.c.length) return r('EL-WDT-1', 'cumple', 'ESPHome trae perro guardián encendido.')
  if (/^#\s*CONFIG_ESP_TASK_WDT(_EN)? is not set/m.test(p.sdk)) return r('EL-WDT-1', 'falta', 'El sdkconfig apaga el perro guardián de tareas. Vuelve a encenderlo.')
  if (/CONFIG_ESP_TASK_WDT(_EN)?=y|CONFIG_WATCHDOG=y/.test(p.sdk) || hay(p.c, /\b(esp_task_wdt_(init|add|reconfigure)|wdt_enable|watchdog_enable|enableLoopWDT|IWDG|rp2040\.wdt_begin|Watchdog\.enable|wdt_install_timeout)\s*\(/)) return r('EL-WDT-1', 'cumple', 'Enciende el perro guardián.')
  if (p.lista.some((f) => /(^|\/)main\/CMakeLists\.txt$/.test(f)) && hay(p.c, /\bapp_main\s*\(/)) return r('EL-WDT-1', 'cumple', 'Es un proyecto de ESP-IDF: el perro guardián de tareas viene encendido y no se apaga.')
  if (!p.c.length) return r('EL-WDT-1', 'sin-medir', 'No encontré el programa de la placa.')
  return r('EL-WDT-1', 'falta', 'No encontré el perro guardián. Enciéndelo (Arduino AVR: wdt_enable; ESP32 con Arduino: enableLoopWDT() o esp_task_wdt_add; Pico: watchdog_enable).')
}
function wdt2(p: Proyecto, is: Funcion[]): ReglaPerfil {
  if (!hay(p.c, /\b(esp_task_wdt_reset|wdt_reset|watchdog_update|feedLoopWDT|IWDG_ReloadCounter|Watchdog\.reset)\s*\(/)) return r('EL-WDT-2', 'sin-medir', 'No alimenta el perro guardián a mano.')
  const timers = new Set<string>()
  for (const re of [/\.callback\s*=\s*&?(\w+)/g, /\bxTimerCreate\s*\((?:[^,]*,){4}\s*&?(\w+)/g, /\.attach(?:_ms)?\s*\([^,]+,\s*&?(\w+)/g]) for (const f of p.c) for (const m of f.limpio.matchAll(re)) timers.add(m[1]!)
  const malas = [...is, ...p.funcs.filter((f) => timers.has(f.nombre))].filter((f) => /\b(esp_task_wdt_reset|wdt_reset|watchdog_update|feedLoopWDT|Watchdog\.reset)\s*\(/.test(f.cuerpo))
  return malas.length ? r('EL-WDT-2', 'falta', 'El perro guardián se alimenta desde una interrupción o un temporizador: seguirá contento aunque el programa esté colgado. Aliméntalo desde el bucle o la tarea que hace el trabajo.', malas.map((f) => `${f.archivo}, renglón ${f.linea}: ${f.nombre}()`)) : r('EL-WDT-2', 'cumple', 'El perro guardián se alimenta desde el trabajo real.')
}

const OTA = /\bArduinoOTA\b|\besp_https_ota\b|\besp_ota_begin\b|\bUpdate\.begin\b|ElegantOTA|httpUpdate|HTTPUpdate|\bOTA\./
const otaYaml = (p: Proyecto) => p.yaml.some((y) => /^ota:/m.test(y.limpio))
function arr2(p: Proyecto): ReglaPerfil {
  if (!hay(p.c, OTA) && !otaYaml(p)) return r('EL-ARR-2', 'sin-medir', 'No se actualiza por aire, así que el modo seguro no es tan necesario.')
  if (otaYaml(p)) return /safe_mode:\s*\n\s+disabled:\s*true/.test(p.yaml.map((y) => y.limpio).join('\n')) ? r('EL-ARR-2', 'falta', 'El modo seguro de ESPHome está apagado.') : r('EL-ARR-2', 'cumple', 'ESPHome entra en modo seguro tras varios reinicios seguidos.')
  return hay(p.c, /RTC_(DATA|NOINIT)_ATTR[^;]*\b(boot|crash|reset|reinicio)\w*|\b(boot|crash|reset)_?[Cc]ount|\bsafe_?[Mm]ode|modo_?seguro/i)
    ? r('EL-ARR-2', 'cumple', 'Cuenta los reinicios y tiene un modo seguro.')
    : r('EL-ARR-2', 'falta', 'Si una actualización lo hace reiniciarse una y otra vez, no hay forma de arreglarlo sin cable. Cuenta los arranques en memoria RTC y, tras varios seguidos, entra en un modo mínimo que permita actualizar.')
}
function arr3(p: Proyecto): ReglaPerfil {
  if (p.yaml.length && p.yaml.some((y) => /^debug:|platform:\s*debug/m.test(y.limpio))) return r('EL-ARR-3', 'cumple', 'ESPHome muestra la causa del reinicio (componente debug).')
  if (!p.c.length && !p.yaml.length) return r('EL-ARR-3', 'sin-medir', 'No encontré el programa de la placa.')
  return hay(p.c, /\b(esp_reset_reason|rtc_get_reset_reason|getResetReason|getResetInfo|MCUSR|watchdog_caused_reboot|watchdog_enable_caused_reboot|RCC_FLAG_\w+RST)\b/)
    ? r('EL-ARR-3', 'cumple', 'Lee la causa del último reinicio.')
    : r('EL-ARR-3', 'falta', 'No anota por qué se reinició. Muéstralo al arrancar (ESP32: esp_reset_reason(); ESPHome: componente «debug»).')
}
const BATERIA = /bater[ií]a|battery|\bpilas?\b|lipo|18650|solar/i
const DUERME = /\b(esp_deep_sleep_start|esp_light_sleep_start|esp_deep_sleep|ESP\.deepSleep|LowPower\.\w+|sleep_mode\s*\(|pm_state_force|sleep_goto_dormant|dormant)\b/
function ener1(p: Proyecto): ReglaPerfil {
  const yaml = p.yaml.map((y) => y.limpio).join('\n')
  if (!BATERIA.test(`${p.readme}\n${yaml}`) && !/battery|bateria/i.test(p.c.map((c) => c.limpio).join('\n').slice(0, 1_000_000))) return r('EL-ENER-1', 'sin-medir', 'No dice que funcione con batería.')
  return hay(p.c, DUERME) || /^deep_sleep:/m.test(yaml) ? r('EL-ENER-1', 'cumple', 'Funciona con batería y sabe dormir. (El consumo real en mA no se puede medir sin la placa.)') : r('EL-ENER-1', 'falta', 'Dice que funciona con batería pero nunca duerme: va a agotar las pilas en días. Usa el sueño profundo entre lecturas.')
}
function ener2(p: Proyecto): ReglaPerfil {
  const llamadas = buscar(p.c, DUERME)
  if (!llamadas.length) return r('EL-ENER-2', 'sin-medir', 'No duerme (o usa ESPHome, que apaga la radio solo).')
  if (!hay(p.c, /\bWiFi\.|esp_wifi_/)) return r('EL-ENER-2', 'cumple', 'Duerme y no usa WiFi.')
  return hay(p.c, /WiFi\.(disconnect\s*\(\s*true|mode\s*\(\s*WIFI_OFF)|esp_wifi_stop|btStop|WiFi\.setSleep\s*\(\s*WIFI_PS/) ? r('EL-ENER-2', 'cumple', 'Apaga la radio antes de dormir.') : r('EL-ENER-2', 'falta', 'Se va a dormir sin apagar el WiFi. Llama a WiFi.disconnect(true) y WiFi.mode(WIFI_OFF) (o esp_wifi_stop) antes.', llamadas.map(lugar))
}

function red3(p: Proyecto): ReglaPerfil {
  const malos: string[] = []
  for (const v of buscar(p.c, /\bWiFi\.softAP\s*\(\s*[^,)]+\)/)) malos.push(`${lugar(v)}: red de configuración sin clave`)
  for (const v of buscar(p.c, /\.autoConnect\s*\(\s*(?:"[^"]*")?\s*\)|\.startConfigPortal\s*\(\s*(?:"[^"]*")?\s*\)/)) malos.push(`${lugar(v)}: portal de WiFiManager sin clave`)
  for (const v of buscar(p.c, /authmode\s*=\s*WIFI_AUTH_OPEN/)) malos.push(`${lugar(v)}: red abierta`)
  for (const y of p.yaml) {
    const m = /^\s+ap:\s*(\{\s*\}|\n(?:\s{4,}.*\n?)*)/m.exec(y.limpio)
    if (m && !/password:/.test(m[0])) malos.push(`${y.archivo}: «ap:» sin password`)
  }
  const usa = hay(p.c, /softAP|WiFiManager|WIFI_MODE_AP|authmode/) || p.yaml.some((y) => /^\s+ap:/m.test(y.limpio))
  if (!usa) return r('EL-RED-3', 'sin-medir', 'No abre una red propia para configurarlo.')
  if (malos.length) return r('EL-RED-3', 'falta', 'Abre una red de configuración sin clave. Ponle una clave (distinta en cada aparato) y que se cierre sola al rato.', malos)
  const cierra = hay(p.c, /setConfigPortalTimeout|setTimeout|softAPdisconnect|ap_timeout/) || p.yaml.length > 0
  return cierra ? r('EL-RED-3', 'cumple', 'La red de configuración tiene clave y se cierra sola.') : r('EL-RED-3', 'falta', 'La red de configuración tiene clave pero no se cierra sola. Ponle un tiempo máximo (WiFiManager: setConfigPortalTimeout).')
}
const LOCAL = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|[\w-]+\.local$|[\w-]+$)/
function red4(p: Proyecto): ReglaPerfil {
  const malos = [
    ...buscar(p.c, /\.setInsecure\s*\(\s*\)|skip_cert_common_name_check\s*=\s*true|\bsetCACert\s*\(\s*(NULL|nullptr)\s*\)/).map((v) => `${lugar(v)}: no revisa el certificado`),
    ...buscar([{ archivo: 'sdkconfig', texto: p.sdk, limpio: p.sdk }], /^CONFIG_ESP_TLS_(INSECURE|SKIP_SERVER_CERT_VERIFY)=y/m).map((v) => `${v.texto} en sdkconfig`),
  ]
  for (const v of buscar(p.c, /"(?:mqtt|http|ws):\/\/([^/":]+)[^"]*"/)) {
    const host = /\/\/([^/":]+)/.exec(v.texto)![1]!
    if (!LOCAL.test(host) && !/example\.(com|org)/.test(host)) malos.push(`${lugar(v)}: se conecta sin cifrar a ${host}`)
  }
  for (const v of buscar(p.c, /\.setServer\s*\(\s*"([^"]+)"\s*,\s*1883\s*\)/)) if (!LOCAL.test(/"([^"]+)"/.exec(v.texto)![1]!)) malos.push(`${lugar(v)}: MQTT sin cifrar (puerto 1883) a un servidor en internet`)
  for (const y of p.yaml) {
    const mq = /^mqtt:[\s\S]*?(?=^\S|$(?![\s\S]))/m.exec(y.limpio)?.[0] ?? ''
    const broker = /broker:\s*"?([^\s"]+)/.exec(mq)?.[1]
    if (broker && !LOCAL.test(broker) && !/!secret/.test(broker) && !/certificate_authority|port:\s*8883/.test(mq)) malos.push(`${y.archivo}: MQTT a ${broker} sin TLS`)
  }
  if (!hay(p.c, /WiFi|esp_wifi|http|mqtt|Ethernet/i) && !p.yaml.length) return r('EL-RED-4', 'sin-medir', 'No se conecta a la red.')
  return malos.length ? r('EL-RED-4', 'falta', 'Se conecta sin cifrar o sin revisar el certificado. Usa https/mqtts con el certificado del servidor.', malos) : r('EL-RED-4', 'cumple', 'No vi conexiones sin cifrar a internet ni certificados sin revisar.')
}
function red6(p: Proyecto): ReglaPerfil {
  const malos = [...buscar(p.c, /\b(TelnetStream|ESPTelnet|RemoteDebug|WiFiServer\s*\w*\s*\(\s*23\s*\)|telnet\b)/i).map((v) => `${lugar(v)}: ${v.texto}`)]
  for (const y of p.yaml) {
    const ws = /^web_server:[\s\S]*?(?=^\S|$(?![\s\S]))/m.exec(y.limpio)?.[0]
    if (ws && !/auth:/.test(ws)) malos.push(`${y.archivo}: página web del aparato sin usuario ni clave`)
  }
  if (!p.c.length && !p.yaml.length) return r('EL-RED-6', 'sin-medir', 'No encontré el programa de la placa.')
  return malos.length ? r('EL-RED-6', 'falta', 'Deja abierta una consola de depuración o una página sin clave. Quítala de la versión final o protégela.', malos) : r('EL-RED-6', 'cumple', 'No abre telnet ni consolas de depuración.')
}

const IGNORADO = (dir: string, lista: string[]) => {
  const gi = lista.filter((f) => /(^|\/)\.gitignore$/.test(f)).map((f) => leer(dir, f) ?? '').join('\n')
  return (archivo: string) => gi.split('\n').map((l) => l.trim()).filter(Boolean).some((l) => archivo.endsWith(l.replace(/^\/|\*\*?\//g, '')) || (l.startsWith('*') && archivo.endsWith(l.slice(1))))
}
function clave1(p: Proyecto): ReglaPerfil {
  const ign = IGNORADO(p.dir, p.lista)
  const malos: string[] = []
  const vistos = [
    ...buscar(p.c, /\bWiFi\.begin\s*\(\s*"[^"]*"\s*,\s*"[^"]+"/, true),
    ...buscar(p.c, /^\s*(?:#define\s+\w*(?:PASS|PSK|PASSWORD|CLAVE|TOKEN|SECRET|API_?KEY)\w*\s+"[^"]{4,}"|(?:static\s+)?(?:const\s+)?(?:char\s*\*?|String)\s*(?:const\s+)?\w*(?:pass|psk|password|clave|token|secret|apikey)\w*\s*(?:\[\s*\d*\s*\])?\s*=\s*"[^"]{4,}")/im, true),
  ].filter((v) => !ign(v.archivo) && !/(^|\/)(secrets?|credentials|config)[\w.-]*\.example|ejemplo|sample|example/i.test(v.archivo) && !/"(tu_|your_|xxx|\*+|changeme|password"|PASSWORD")/i.test(v.texto))
  malos.push(...vistos.map(lugar))
  for (const y of p.yaml) for (const v of buscar([y], /^\s*(?:password|key|ota_password|encryption_key|api_key):\s*["']?[^\s"'!][^\s"']{3,}/m, true)) if (!/!secret/.test(v.texto)) malos.push(lugar(v))
  for (const f of p.lista.filter((x) => /(^|\/)(secrets\.ya?ml|secrets\.h|credentials\.h|arduino_secrets\.h)$/.test(x))) if (!ign(f)) malos.push(`${f} no está en .gitignore`)
  if (!p.c.length && !p.yaml.length) return r('EL-CLAVE-1', 'sin-medir', 'No encontré el programa de la placa.')
  return malos.length ? r('EL-CLAVE-1', 'falta', 'Hay claves escritas en el código (no las muestro). Pásalas a un archivo aparte que esté en .gitignore (secrets.h o secrets.yaml con «!secret») y, si ya subiste el código, cámbialas.', malos) : r('EL-CLAVE-1', 'cumple', 'Las claves están en un archivo aparte ignorado por git.')
}
const DEBILES = /^(admin|password|12345678|123456789|1234567890|00000000|11111111|87654321|esphome|arduino|esp32|esp8266|qwerty\w*|default|root|12345|123456|pass(word)?123|changeme)$/i
function clave2(p: Proyecto): ReglaPerfil {
  const malos: string[] = []
  const textos = [...p.c, ...p.yaml]
  for (const v of buscar(textos, /(?:setPassword\s*\(|softAP\s*\([^,]+,|autoConnect\s*\([^,]+,|setAuth\s*\([^,]+,|password:)\s*["']([^"']+)["']/, true)) {
    const clave = /["']([^"']+)["']\s*\)?\s*;?\s*$/.exec(v.texto)?.[1] ?? ''
    if (DEBILES.test(clave)) malos.push(`${lugar(v)}: clave de fábrica`)
  }
  if (!hay(textos, /setPassword|softAP|autoConnect|setAuth|password:/, true)) return r('EL-CLAVE-2', 'sin-medir', 'No encontré claves de actualización, de la página ni de la red del aparato.')
  return malos.length ? r('EL-CLAVE-2', 'falta', 'Usa una clave de fábrica conocida. Que cada aparato tenga la suya o que se elija al configurarlo.', malos) : r('EL-CLAVE-2', 'cumple', 'No usa claves de fábrica conocidas.')
}
function ota1(p: Proyecto): ReglaPerfil {
  const yamlOta = p.yaml.filter((y) => /^ota:/m.test(y.limpio))
  if (!hay(p.c, OTA) && !yamlOta.length) return r('EL-OTA-1', 'sin-medir', 'No se actualiza por aire.')
  const malos: string[] = []
  if (hay(p.c, /\bArduinoOTA\.begin\b/) && !hay(p.c, /ArduinoOTA\.setPassword(Hash)?\s*\(/)) malos.push('ArduinoOTA sin setPassword')
  if (hay(p.c, /ElegantOTA\.begin/) && !hay(p.c, /ElegantOTA\.(setAuth|begin\s*\([^,)]+,[^,)]+,)/)) malos.push('ElegantOTA sin usuario ni clave')
  if (hay(p.c, /\bUpdate\.begin\b/) && !hay(p.c, /authenticate\s*\(|Update\.setMD5|Update\.installSignature|esp_secure_boot/)) malos.push('Recibe el programa por la web (Update.begin) sin pedir clave')
  for (const y of yamlOta) {
    const bloque = /^ota:[\s\S]*?(?=^\S|$(?![\s\S]))/m.exec(y.limpio)![0]
    if (!/password:/.test(bloque)) malos.push(`${y.archivo}: «ota:» sin password`)
  }
  if (hay(p.c, /esp_https_ota|esp_ota_begin/) && !/CONFIG_SECURE_SIGNED_ON_UPDATE\w*=y|CONFIG_SECURE_BOOT=y/.test(p.sdk) && !hay(p.c, /cert_pem|crt_bundle_attach/)) malos.push('ESP-IDF: actualiza sin firma ni certificado del servidor')
  return malos.length ? r('EL-OTA-1', 'falta', 'Cualquiera en la red puede cargarle otro programa. Pide clave o firma para actualizar.', malos) : r('EL-OTA-1', 'cumple', 'La actualización por aire pide clave o firma.')
}
function ota2(p: Proyecto): ReglaPerfil {
  if (!hay(p.c, OTA) && !p.yaml.some((y) => /^ota:/m.test(y.limpio))) return r('EL-OTA-2', 'sin-medir', 'No se actualiza por aire.')
  if (p.yaml.length && !p.c.length) return r('EL-OTA-2', 'cumple', 'ESPHome vuelve al modo seguro si la versión nueva no arranca.')
  if (!hay(p.c, /\bapp_main\s*\(/)) return r('EL-OTA-2', 'sin-medir', 'Con Arduino no se puede saber leyendo el código si vuelve a la versión anterior.')
  const rollback = /CONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE=y/.test(p.sdk)
  const marca = buscar(p.c, /esp_ota_mark_app_valid_cancel_rollback\s*\(/)
  if (!rollback) return r('EL-OTA-2', 'falta', 'Falta CONFIG_BOOTLOADER_APP_ROLLBACK_ENABLE=y en sdkconfig: si la versión nueva falla, no vuelve sola a la anterior.')
  if (!marca.length) return r('EL-OTA-2', 'falta', 'La vuelta atrás está encendida, pero el programa nunca dice que la versión nueva funciona (esp_ota_mark_app_valid_cancel_rollback): siempre volverá a la anterior.')
  const main = p.funcs.find((f) => f.nombre === 'app_main')
  const temprano = main && /^\{\s*(?:[\w\s*=]*;\s*)?esp_ota_mark_app_valid_cancel_rollback/.test(main.cuerpo)
  return temprano ? r('EL-OTA-2', 'falta', 'Marca la versión como buena al principio de app_main, antes de probar nada. Hazlo después de conectar y leer los sensores.', marca.map(lugar)) : r('EL-OTA-2', 'cumple', 'Si la versión nueva falla su revisión, vuelve sola a la anterior.')
}
function ota4(p: Proyecto): ReglaPerfil {
  if (!hay(p.c, /esp_https_ota|esp_ota_begin/)) return r('EL-OTA-4', 'sin-medir', 'Solo aplica a ESP-IDF con actualización por aire.')
  return /CONFIG_BOOTLOADER_APP_ANTI_ROLLBACK=y/.test(p.sdk) ? r('EL-OTA-4', 'cumple', 'No acepta versiones más viejas.') : r('EL-OTA-4', 'sin-medir', 'Es solo para productos que se venden. Puzel lo recomienda pero no lo pide ni lo enciende: los eFuse no se pueden deshacer.')
}
function ota5(p: Proyecto): ReglaPerfil {
  const sec = p.lista.some((f) => /^(\.github\/)?security(\.md)?$/i.test(f))
  const soporte = /soporte|support(ed)? (until|period|versions)|end of life|\bEOL\b|actualizaciones hasta|updates? until/i.test(p.readme)
  if (sec && soporte) return r('EL-OTA-5', 'cumple', 'Tiene SECURITY.md y dice hasta cuándo habrá actualizaciones.')
  return r('EL-OTA-5', 'falta', `${sec ? '' : 'Falta SECURITY.md (cómo avisar una falla). '}${soporte ? '' : 'El README no dice hasta cuándo habrá actualizaciones.'}`.trim())
}
function pru1(p: Proyecto): ReglaPerfil {
  const native = /^\s*platform\s*=\s*native/m.test(p.pio) && p.lista.some((f) => /^test\//.test(f))
  const otras = p.lista.some((f) => /(^|\/)(testcase\.yaml|CTestTestfile|test_\w+\.(c|cpp))$/.test(f)) || p.lista.some((f) => /(^|\/)CMakeLists\.txt$/.test(f) && /add_test|enable_testing/.test(leer(p.dir, f) ?? ''))
  if (native || otras) return r('EL-PRU-1', 'cumple', 'Tiene pruebas que corren en el computador (que pasen se medirá al compilar).')
  return r('EL-PRU-1', 'falta', 'No hay pruebas que corran en el computador. Separa la lógica del hardware y pruébala con «pio test -e native».')
}
function pru8(p: Proyecto): ReglaPerfil {
  if (!p.readme) return r('EL-PRU-8', 'falta', 'No hay README.')
  const falta = [
    [/esp32|esp8266|arduino|pico|rp2040|stm32|nrf\d|atmega|placa|board/i, 'qué placa usa'],
    [/pio run|idf\.py build|arduino-cli compile|compil|build|esphome (run|compile)/i, 'cómo compilar'],
    [/upload|flash|grabar|subir|esptool|esphome run|picotool/i, 'cómo grabar'],
    [/\|\s*(gpio|pin)|pinout|wiring|conexi|conectar|esquema|schematic/i, 'cómo conectar (tabla de pines)'],
  ].filter(([re]) => !(re as RegExp).test(p.readme)).map(([, n]) => n as string)
  return falta.length ? r('EL-PRU-8', 'falta', `Al README le falta: ${falta.join(', ')}.`) : r('EL-PRU-8', 'cumple', 'El README dice placa, cómo compilar, grabar y conectar.')
}
function kicad4(p: Proyecto): ReglaPerfil {
  if (!p.lista.some((f) => f.endsWith('.kicad_pro'))) return r('EL-KICAD-4', 'sin-medir', 'No tiene circuito de KiCad.')
  const malos: string[] = []
  for (const f of p.lista.filter((x) => /(^|\/)(sym|fp)-lib-table$/.test(x)))
    for (const m of (leer(p.dir, f) ?? '').matchAll(/\(uri\s+"?([^")]+)"?\)/g)) if (!/^\$\{(KIPRJMOD|KICAD\d*_\w+)\}/.test(m[1]!)) malos.push(`${f}: ${m[1]}`)
  return malos.length ? r('EL-KICAD-4', 'falta', 'Las bibliotecas del circuito apuntan a carpetas de un computador. Cópialas al proyecto y usa ${KIPRJMOD}.', malos) : r('EL-KICAD-4', 'cumple', 'Las bibliotecas propias están dentro del proyecto.')
}

/** Las reglas de electrónica que se miden leyendo archivos. `copia` es la carpeta (no se cambia nada). */
export async function reglasElectronica(copia: string): Promise<ReglaPerfil[]> {
  const p = proyecto(copia)
  const pins = pinesUsados(p)
  const is = isrs(p)
  return [comp3(p), pin1(p), pin2(p, pins), pin3(p, pins), pin4(p, pins), pin5(p), bucle1(p), bucle2(p), isr1(p, is), isr2(p, is), isr3(p), wdt1(p), wdt2(p, is), arr2(p), arr3(p), ener1(p), ener2(p), red3(p), red4(p), red6(p), clave1(p), clave2(p), ota1(p), ota2(p), ota4(p), ota5(p), pru1(p), pru8(p), kicad4(p)]
}
export type { Visto }
