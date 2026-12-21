/**
 * Juegos: las reglas de docs/reglas/juegos.md que se miden SOLO leyendo archivos (sin abrir el motor ni la pantalla):
 * nada pesado en cada cuadro, guardar la partida con cuidado, controles cambiables, accesibilidad declarada, tamaños y
 * licencias de los recursos. Lo que necesita jugar de verdad queda para la etapa pesada.
 */
import type { ReglaPerfil } from '../tipos'
import { bloqueSangria, buscar, constructor, fuentes, funcionesC, funcionesPy, hay, leer, listar, lugar, tamano, type Fuente } from './codigo'
import { closeSync, openSync, readSync } from 'node:fs'
import { join } from 'node:path'

const GAG = 'https://gameaccessibilityguidelines.com/full-list/'
const XAG = (n: number) => `https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/${n}`
export const META_JU = {
  'JU-REN-5': { regla: 'Nada pesado en cada cuadro', porque: 'Cargar archivos 60 veces por segundo da tirones.', enlace: 'https://docs.godotengine.org/en/stable/tutorials/best_practices/logic_preferences.html' },
  'JU-GUA-2': { regla: 'Un corte a mitad de guardar no borra la partida', porque: 'Si se escribe encima del archivo y se corta la luz, se pierde todo.', enlace: 'https://github.com/luanti-org/luanti/blob/master/src/filesys.cpp' },
  'JU-GUA-4': { regla: 'La partida guarda su versión', porque: 'Sin versión, una actualización del juego no sabe leer las partidas viejas.', enlace: 'https://github.com/CleverRaven/Cataclysm-DDA' },
  'JU-GUA-5': { regla: 'La partida se guarda en la carpeta de datos del usuario', porque: 'La carpeta del juego no se puede escribir en Windows o macOS, o se borra al actualizar.', enlace: 'https://docs.godotengine.org/en/stable/tutorials/io/data_paths.html' },
  'JU-GUA-6': { regla: 'Las partidas no se cargan con código ejecutable', porque: 'Una partida compartida podría ejecutar programas en tu computador.', enlace: 'https://docs.python.org/3/library/pickle.html' },
  'JU-CON-1': { regla: 'Los controles se pueden cambiar dentro del juego', porque: 'Hay personas que no pueden usar las teclas elegidas por quien hizo el juego.', enlace: XAG(107) },
  'JU-CON-5': { regla: 'Nada exige dos botones a la vez', porque: 'Apretar dos botones a la vez es imposible para muchas personas.', enlace: XAG(107) },
  'JU-ACC-1': { regla: 'Subtítulos para todo diálogo con voz', porque: 'Sin subtítulos, quien no oye bien se pierde la historia.', enlace: XAG(104) },
  'JU-ACC-4': { regla: 'Nada importante se avisa solo con sonido', porque: 'Quien juega sin sonido no se entera del peligro.', enlace: XAG(103) },
  'JU-ACC-5': { regla: 'Volumen separado de música, efectos y voces', porque: 'Hay personas que necesitan bajar la música para entender las voces.', enlace: GAG },
  'JU-ACC-8': { regla: 'Se puede elegir la dificultad o ayudas', porque: 'Sin eso, mucha gente no puede terminar el juego.', enlace: GAG },
  'JU-ACC-9': { regla: 'Los textos avanzan al ritmo de quien juega', porque: 'Quien lee lento pierde los diálogos que desaparecen solos.', enlace: GAG },
  'JU-REC-2': { regla: 'Imágenes de tamaño razonable y música comprimida', porque: 'Una textura enorme o música en WAV hacen que el juego pese y cargue lento.', enlace: 'https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_audio_samples.html' },
  'JU-REC-4': { regla: 'Cada imagen, sonido y fuente tiene su licencia anotada', porque: 'Los recursos bajados de internet suelen pedir crédito, y sin él no se puede publicar.', enlace: 'https://reuse.software/' },
  'JU-REC-5': { regla: 'No hay recursos sin usar', porque: 'Archivos que nadie usa solo agrandan el juego.', enlace: 'https://github.com/OpenTTD/OpenTTD/blob/master/.github/workflows/unused-strings.yml' },
}
const r = constructor(META_JU)

const IMG = /\.(png|jpe?g|webp|bmp|tga|gif|svg|ktx2?|dds)$/i
const AUD = /\.(wav|ogg|mp3|flac|opus|m4a)$/i
const FUENTE = /\.(ttf|otf|woff2?|fnt)$/i
const RECURSO = (f: string) => IMG.test(f) || AUD.test(f) || FUENTE.test(f)

interface Juego {
  dir: string
  lista: string[]
  codigo: Fuente[]
  /** Escenas y recursos de texto (Godot .tscn/.tres, project.godot, mapas .tmx/.json). */
  escenas: Fuente[]
  motor: 'godot' | 'pygame' | 'love' | 'web' | 'bevy' | 'unity' | 'raylib' | null
  recursos: string[]
}
function juego(dir: string): Juego {
  const lista = listar(dir)
  const codigo = fuentes(dir, /\.(gd|py|lua|[cm]?[jt]sx?|rs|cs|c|cpp|h)$/i, lista)
  const escenas = fuentes(dir, /\.(tscn|tres|godot|tmx|tsx|ldtk)$|(^|\/)(levels?|maps?|niveles|data)\/.*\.json$/i, lista)
  const todo = codigo.map((c) => c.limpio).join('\n').slice(0, 3_000_000)
  const motor = lista.includes('project.godot') ? 'godot' : /\bimport pygame|from pygame/.test(todo) ? 'pygame' : /\blove\.(load|update|draw)\b/.test(todo) ? 'love' : /\bbevy::/.test(todo) ? 'bevy' : /\bUnityEngine\b/.test(todo) ? 'unity' : /\bInitWindow\s*\(/.test(todo) ? 'raylib' : /\bPhaser\b|from ['"](phaser|pixi\.js|kaplay|kaboom|excalibur)/.test(todo) ? 'web' : null
  return { dir, lista, codigo, escenas, motor, recursos: lista.filter((f) => RECURSO(f) && !/(^|\/)(addons|node_modules|\.godot|android|ios|export)\//.test(f) && !/(^|\/)(icon|favicon|logo)\.(svg|png|ico)$|(^|\/)(screenshots?|capturas|docs?|\.github|readme[-_]?(assets|images|img)|media[-_]?readme)\//i.test(f)) }
}

/** Funciones que corren en cada cuadro, según el motor. */
function porCuadro(j: Juego): { nombre: string; archivo: string; linea: number; cuerpo: string }[] {
  const py = funcionesPy(j.codigo.filter((c) => /\.(gd|py)$/.test(c.archivo)))
  const c = funcionesC(j.codigo.filter((x) => !/\.(gd|py|lua)$/.test(x.archivo)))
  const fuera: { nombre: string; archivo: string; linea: number; cuerpo: string }[] = [...py.filter((f) => /^_?(process|physics_process|update|draw|on_draw|on_update|tick)$/.test(f.nombre)), ...c.filter((f) => /^(update|Update|FixedUpdate|LateUpdate|draw|render|tick)$/.test(f.nombre))]
  // Pygame: el bucle «while corriendo:»; LÖVE: love.update/love.draw; raylib: while (!WindowShouldClose())
  for (const f of j.codigo) {
    const ls = f.limpio.split('\n')
    ls.forEach((l, i) => {
      if (/^\s*while\s+(True|not\s+\w+|\w*(running|corriendo|jugando|playing)\w*)\s*:/.test(l) && /\.py$/.test(f.archivo)) fuera.push({ nombre: 'bucle principal', archivo: f.archivo, linea: i + 1, cuerpo: bloqueSangria(f.limpio, i) })
      if (/^\s*function\s+love\.(update|draw)\s*\(/.test(l)) {
        let k = i + 1
        while (k < ls.length && !/^end\b/.test(ls[k]!)) k++
        fuera.push({ nombre: l.trim().slice(9).split('(')[0]!, archivo: f.archivo, linea: i + 1, cuerpo: ls.slice(i, k).join('\n') })
      }
    })
  }
  for (const f of c.filter((x) => /WindowShouldClose/.test(x.cuerpo))) fuera.push({ ...f, nombre: 'bucle principal' })
  return fuera
}
function ren5(j: Juego): ReglaPerfil {
  const fs = porCuadro(j)
  if (!fs.length) return r('JU-REN-5', 'sin-medir', 'No encontré las funciones que corren en cada cuadro (_process, update, el bucle principal).')
  const PESADO = /\b(load|preload_resource|ResourceLoader\.load|FileAccess\.open|pygame\.image\.load|pygame\.font\.(Font|SysFont)|pygame\.mixer\.Sound|love\.graphics\.new(Image|Font)|love\.audio\.newSource|LoadTexture|LoadImage|LoadSound|LoadFont|Resources\.Load|this\.load\.\w+|open)\s*\(/
  const malos = fs.flatMap((f) => {
    const m = PESADO.exec(f.cuerpo)
    return m ? [`${f.archivo}, renglón ${f.linea + f.cuerpo.slice(0, m.index).split('\n').length - 1}: ${m[0].replace(/\s*\($/, '')} dentro de ${f.nombre}`] : []
  })
  return malos.length ? r('JU-REN-5', 'falta', 'Carga archivos en cada cuadro. Cárgalos una vez al empezar (o con preload) y guárdalos en una variable.', malos) : r('JU-REN-5', 'cumple', `Las ${fs.length} funciones de cada cuadro no cargan archivos.`)
}

const GUARDA = /save|guard|partida|progress|progreso|slot/i
function escrituras(j: Juego) {
  return [
    ...buscar(j.codigo, /FileAccess\.open(?:_encrypted\w*|_compressed)?\s*\(([^,]+),\s*FileAccess\.(?:WRITE|READ_WRITE|WRITE_READ)/),
    ...buscar(j.codigo, /\bopen\s*\(([^,)]+),\s*['"][wa]b?\+?['"]/),
    ...buscar(j.codigo, /love\.filesystem\.write\s*\(([^,]+)/),
    ...buscar(j.codigo, /File\.WriteAll(?:Text|Bytes)\s*\(([^,]+)/),
    ...buscar(j.codigo, /(?:fs\.)?writeFileSync\s*\(([^,]+)/),
  ].filter((v) => GUARDA.test(v.texto) || GUARDA.test(v.archivo))
}
function gua2(j: Juego): ReglaPerfil {
  if (hay(j.codigo, /localStorage\.setItem|PlayerPrefs\.Set/) && !escrituras(j).length) return r('JU-GUA-2', 'cumple', 'Guarda en el almacenamiento del navegador o del motor, que no queda a medias.')
  const es = escrituras(j)
  if (!es.length) return r('JU-GUA-2', 'sin-medir', 'No encontré dónde guarda la partida.')
  const renombra = hay(j.codigo, /DirAccess\.rename|rename_absolute|os\.replace|os\.rename|Path\([^)]*\)\.replace|\.replace\s*\(\s*\w*(tmp|temp)|File\.Replace|File\.Move|renameSync|love\.filesystem\.(remove|rename)|\.tmp['"]|\.bak['"]|backup|respaldo/i)
  return renombra ? r('JU-GUA-2', 'cumple', 'Guarda en un archivo aparte y lo cambia de nombre al final (o deja copia).') : r('JU-GUA-2', 'falta', 'Escribe la partida directo encima del archivo. Si el juego se cierra a la mitad, se pierde. Escribe en «partida.tmp» y renómbralo al terminar.', es.map(lugar))
}
function gua4(j: Juego): ReglaPerfil {
  const es = escrituras(j)
  const web = buscar(j.codigo, /localStorage\.setItem\s*\([^)]*(save|guard|partida|progress)/i)
  if (!es.length && !web.length) return r('JU-GUA-4', 'sin-medir', 'No encontré dónde guarda la partida.')
  const archivos = new Set([...es, ...web].map((v) => v.archivo))
  const con = j.codigo.filter((c) => archivos.has(c.archivo)).some((c) => /["']?(save_?version|version|versi[oó]n|format_?version|schema)["']?\s*[:=]/i.test(c.limpio) || /\bSAVE_VERSION\b|\bVERSION\b/.test(c.limpio))
  return con ? r('JU-GUA-4', 'cumple', 'La partida lleva su versión.') : r('JU-GUA-4', 'falta', 'Lo que guarda no lleva número de versión. Agrega «version» a la partida, así una actualización sabe leer las viejas.', [...archivos])
}
function gua5(j: Juego): ReglaPerfil {
  const es = escrituras(j)
  if (!es.length) return r('JU-GUA-5', hay(j.codigo, /localStorage|PlayerPrefs|user:\/\//) ? 'cumple' : 'sin-medir', hay(j.codigo, /localStorage|PlayerPrefs|user:\/\//) ? 'Guarda en el lugar que da el motor o el navegador.' : 'No encontré dónde guarda la partida.')
  const malos = es.filter((v) => /res:\/\/|__file__|os\.getcwd|['"]\.?\/?[\w-]+\.(json|sav|dat|save|txt)['"]|Application\.dataPath/.test(v.texto) && !/user:\/\//.test(v.texto))
  const bien = hay(j.codigo, /user:\/\/|platformdirs|appdirs|user_data_dir|APPDATA|XDG_DATA_HOME|expanduser|Path\.home|love\.filesystem|persistentDataPath|getSaveDirectory/)
  return malos.length && !bien ? r('JU-GUA-5', 'falta', 'Guarda la partida dentro de la carpeta del juego. Usa la carpeta de datos del usuario (Godot: user://; Python: platformdirs).', malos.map(lugar)) : malos.length ? r('JU-GUA-5', 'falta', 'Algunas partidas se guardan dentro de la carpeta del juego.', malos.map(lugar)) : r('JU-GUA-5', 'cumple', 'Guarda en la carpeta de datos del usuario.')
}
function gua6(j: Juego): ReglaPerfil {
  const malos = buscar(j.codigo, /\bpickle\.loads?\s*\(|\bmarshal\.loads?\s*\(|\bshelve\.open\s*\(|\byaml\.load\s*\((?![^)]*SafeLoader)|\bstr_to_var\s*\(|\bbytes_to_var_with_objects\s*\(|get_var\s*\(\s*true\s*\)|\beval\s*\([^)]*(save|partida|localStorage|data)|BinaryFormatter\s*\(\s*\)\.Deserialize|\bloadstring\s*\(/i)
  if (!malos.length && !escrituras(j).length && !hay(j.codigo, /localStorage|PlayerPrefs/)) return r('JU-GUA-6', 'sin-medir', 'No encontré dónde guarda ni carga la partida.')
  return malos.length ? r('JU-GUA-6', 'falta', 'Carga datos con una función que puede ejecutar código (pickle, str_to_var, eval…). Una partida compartida podría ejecutar programas. Usa JSON.', malos.map(lugar)) : r('JU-GUA-6', 'cumple', 'Carga las partidas como datos (JSON o similar), sin ejecutar código.')
}

function con1(j: Juego): ReglaPerfil {
  const fijas = [
    ...buscar(j.codigo, /Input\.is_key_(?:pressed|label_pressed|physical_pressed)\s*\(\s*KEY_|\.(?:physical_)?keycode\s*==\s*KEY_/),
    ...buscar(j.codigo, /(?:event\.key|\.key)\s*==\s*pygame\.K_\w+|keys?\s*\[\s*pygame\.K_\w+\s*\]/),
    ...buscar(j.codigo, /love\.keyboard\.isDown\s*\(\s*['"]/),
    ...buscar(j.codigo, /IsKeyDown\s*\(\s*KEY_|Input\.GetKey(?:Down)?\s*\(\s*KeyCode\./),
    ...buscar(j.codigo, /\b(?:e|event)\.(?:key|code)\s*===?\s*['"](?:Arrow\w+|Key\w|Space|\w)['"]/),
  ]
  const remapeo = hay(j.codigo, /InputMap\.action_(add_event|erase_events?)|rebind|remap|reasign|keybind|key_?bindings?|controles\s*\[|CONTROLES\s*=|controls\s*=\s*\{|PlayerInput|InputActionRebinding/i)
  if (!fijas.length && !hay(j.codigo, /is_action_|get_action_strength|Input\.get_(axis|vector)|pygame\.K_|love\.keyboard|IsKeyDown|GetKey|keydown|KeyCode/)) return r('JU-CON-1', 'sin-medir', 'No encontré cómo lee el teclado.')
  if (fijas.length && !remapeo) return r('JU-CON-1', 'falta', 'Las teclas están escritas fijas en el código y no hay pantalla para cambiarlas. Usa acciones con nombre («saltar», «pausa») y deja cambiarlas en Opciones.', fijas.map(lugar))
  if (!remapeo) return r('JU-CON-1', 'falta', 'Usa acciones con nombre, pero no hay forma de cambiarlas dentro del juego (en Godot: InputMap.action_erase_events y action_add_event desde Opciones).')
  return r('JU-CON-1', 'cumple', `Los controles se pueden cambiar${fijas.length ? ` (aunque quedan ${fijas.length} teclas fijas en el código)` : ''}. Que de verdad funcione se probará jugando.`)
}
function con5(j: Juego): ReglaPerfil {
  const malos = [
    ...buscar(j.codigo, /Input\.is_action_pressed\s*\([^)]*\)\s*(?:and|&&)\s*Input\.is_action_(?:just_)?pressed\s*\(/),
    ...buscar(j.codigo, /keys\s*\[\s*pygame\.K_\w+\s*\]\s*and\s*keys\s*\[\s*pygame\.K_\w+\s*\]/),
    ...buscar(j.codigo, /isDown\s*\([^)]*\)\s*and\s*love\.keyboard\.isDown/),
    ...buscar(j.codigo, /IsKeyDown\s*\([^)]*\)\s*&&\s*IsKeyDown/),
  ]
  if (!hay(j.codigo, /is_action_|get_action_strength|pygame\.K_|isDown|IsKeyDown|GetKey/)) return r('JU-CON-5', 'sin-medir', 'No encontré cómo lee el teclado.')
  const alternativa = hay(j.codigo, /toggle|alternar|hold_?to|mantener/i)
  return malos.length && !alternativa ? r('JU-CON-5', 'falta', 'Hay acciones que piden dos botones a la vez. Deja una sola tecla para eso, o una opción para usarlas por separado.', malos.map(lugar)) : r('JU-CON-5', 'cumple', 'Ninguna acción exige dos botones a la vez (revisado leyendo el código).')
}

const VOZ = /(^|\/)(voices?|voz|voces|vo|dialog(ue)?s?|dialogos?|narrat\w*|lines)\//i
function acc1(j: Juego): ReglaPerfil {
  const voces = j.recursos.filter((f) => AUD.test(f) && VOZ.test(f))
  if (!voces.length) return r('JU-ACC-1', 'sin-medir', 'No encontré voces grabadas (carpeta voices/, voz/ o dialog/).')
  const textos = [...j.lista.filter((f) => /\.(csv|po|pot|json|ya?ml|srt|vtt|translation|txt|tres|dialogue)$/i.test(f)).map((f) => leer(j.dir, f) ?? ''), ...j.codigo.map((c) => c.texto)].join('\n')
  const sin = voces.filter((v) => {
    const base = v.slice(v.lastIndexOf('/') + 1).replace(/\.\w+$/, '')
    return !textos.includes(base)
  })
  const opcion = /subtit|subt[ií]tulos|captions?/i.test(textos)
  if (sin.length) return r('JU-ACC-1', 'falta', `Hay voces sin su texto (${sin.length} de ${voces.length}). Cada voz necesita su subtítulo en la tabla de textos.`, sin)
  return opcion ? r('JU-ACC-1', 'cumple', 'Cada voz tiene su texto y hay opción de subtítulos.') : r('JU-ACC-1', 'falta', 'Las voces tienen texto, pero no hay opción de subtítulos en el menú.')
}
function acc4(j: Juego): ReglaPerfil {
  const avisos = buscar(j.codigo, /\b\w*(alarm|alert|alerta|warn\w*|danger|peligro|beep|timer_?(low|out)|low_?health|poca_?vida|hurt|dano|daño)\w*\b[^\n]*\.(play|Play)\s*\(|(play|Play)\w*\s*\([^)\n]*(alarm|alert|alerta|warn|danger|peligro|beep|low_?health|hurt)/i)
  if (!avisos.length) return r('JU-ACC-4', 'sin-medir', 'No encontré sonidos de aviso (alarma, peligro, poca vida).')
  const malos = avisos.filter((v) => {
    const f = j.codigo.find((c) => c.archivo === v.archivo)!
    const cerca = f.limpio.split('\n').slice(Math.max(0, v.linea - 6), v.linea + 5).join('\n')
    return !/flash|blink|parpade|shake|modulate|tint|color|visible|show|emit|particle|icon|label|text|anim|highlight|sprite|vignette|hud/i.test(cerca)
  })
  return malos.length ? r('JU-ACC-4', 'falta', 'Hay avisos que solo suenan. Acompáñalos con algo que se vea (un parpadeo, un ícono, un texto).', malos.map(lugar)) : r('JU-ACC-4', 'cumple', 'Los sonidos de aviso van junto con una señal visual (revisado leyendo el código).')
}
function acc5(j: Juego): ReglaPerfil {
  if (!j.recursos.some((f) => AUD.test(f))) return r('JU-ACC-5', 'sin-medir', 'El juego no tiene sonido.')
  const todo = [...j.codigo, ...j.escenas].map((c) => c.limpio).join('\n')
  const buses = (leer(j.dir, 'default_bus_layout.tres') ?? '').match(/bus\/\d+\/name/g)?.length ?? 0
  const separado = buses >= 2 || /set_bus_volume_(db|linear)[\s\S]{0,400}set_bus_volume_(db|linear)/.test(todo) || (/(music|musica|música)_?vol/i.test(todo) && /(sfx|effects?|efectos)_?vol/i.test(todo))
  return separado ? r('JU-ACC-5', 'cumple', 'Tiene volúmenes separados para música y efectos.') : r('JU-ACC-5', 'falta', 'No hay volúmenes separados. Pon música, efectos y voces en canales distintos (en Godot: buses de audio) con un control para cada uno en Opciones.')
}
function acc8(j: Juego): ReglaPerfil {
  if (!j.codigo.length) return r('JU-ACC-8', 'sin-medir', 'No encontré el código del juego.')
  const todo = [...j.codigo, ...j.escenas].map((c) => c.texto).join('\n')
  return /difficult|dificultad|easy_?mode|modo_?f[aá]cil|assist_?mode|asistid|game_?speed|velocidad_?del_?juego|time_?scale\s*=\s*\w*(option|setting|opcion|ajuste)|invencib|invincib/i.test(todo) ? r('JU-ACC-8', 'cumple', 'Se puede elegir la dificultad o ayudas.') : r('JU-ACC-8', 'falta', 'No hay niveles de dificultad ni ayudas (más tiempo, menos daño, juego más lento). Agrega al menos una opción.')
}
function acc9(j: Juego): ReglaPerfil {
  const dialogos = j.codigo.filter((c) => /dialog|di[aá]logo|subtit|conversation|message_?box|textbox|typewriter/i.test(c.archivo) || /class_name\s+\w*Dialog/i.test(c.limpio))
  if (!dialogos.length) return r('JU-ACC-9', 'sin-medir', 'No encontré un sistema de diálogos.')
  const solos = buscar(dialogos, /create_timer\s*\([^)]*\)\.timeout|Timer\.new\(|\$Timer\.start|setTimeout\s*\(|pygame\.time\.set_timer|time\.sleep\s*\(|delayedCall\s*\(/)
  const espera = hay(dialogos, /ui_accept|is_action_just_pressed|_input\s*\(|_unhandled_input|KEYDOWN|keypressed|pointerdown|on\(\s*['"](keydown|pointerdown)/)
  return solos.length && !espera ? r('JU-ACC-9', 'falta', 'Los diálogos se pasan solos con un temporizador. Deja que la persona apriete un botón para seguir (o una opción para esperar).', solos.map(lugar)) : r('JU-ACC-9', 'cumple', 'Los diálogos esperan a que la persona siga.')
}

/** Ancho y alto de una imagen PNG, JPEG, WebP o GIF leyendo solo la cabecera. */
export function medidasImagen(b: Buffer): [number, number] | null {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)]
  if (b.length >= 10 && b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)]
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const t = b.toString('latin1', 12, 16)
    if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
    if (t === 'VP8L') {
      const v = b.readUInt32LE(21)
      return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]
    }
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null
      const m = b[i + 1]!
      const largo = b.readUInt16BE(i + 2)
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
      i += 2 + largo
    }
  }
  return null
}
function cabecera(dir: string, rel: string, n = 64 * 1024): Buffer {
  try {
    const fd = openSync(join(dir, rel), 'r')
    try {
      const b = Buffer.alloc(n)
      return b.subarray(0, readSync(fd, b, 0, n, 0))
    } finally {
      closeSync(fd)
    }
  } catch {
    return Buffer.alloc(0)
  }
}
function rec2(j: Juego): ReglaPerfil {
  if (!j.recursos.length) return r('JU-REC-2', 'sin-medir', 'No encontré imágenes ni sonidos.')
  const malos: string[] = []
  for (const f of j.recursos.filter((x) => /\.(png|jpe?g|webp|gif)$/i.test(x))) {
    const m = medidasImagen(cabecera(j.dir, f))
    if (m && Math.max(...m) > 4096) malos.push(`${f}: ${m[0]}×${m[1]} píxeles`)
  }
  for (const f of j.recursos.filter((x) => /\.wav$/i.test(x))) {
    const b = cabecera(j.dir, f, 64)
    const porSeg = b.length >= 32 ? b.readUInt32LE(28) : 0
    const seg = porSeg ? tamano(j.dir, f) / porSeg : 0
    if (seg > 30 || tamano(j.dir, f) > 10 * 1024 * 1024) malos.push(`${f}: ${seg ? `${Math.round(seg)} s` : `${Math.round(tamano(j.dir, f) / 1048576)} MB`} en WAV (usa OGG)`)
  }
  return malos.length ? r('JU-REC-2', 'falta', 'Hay imágenes enormes o música larga sin comprimir. Achica las imágenes al tamaño en que se ven y pasa la música a OGG.', malos) : r('JU-REC-2', 'cumple', `Las ${j.recursos.length} imágenes y sonidos tienen tamaños razonables.`)
}
function rec4(j: Juego): ReglaPerfil {
  if (!j.recursos.length) return r('JU-REC-4', 'sin-medir', 'No encontré imágenes, sonidos ni fuentes.')
  const creditos = j.lista.filter((f) => /(^|\/)(credits?|cr[eé]ditos|attributions?|atribuci\w*|authors?|third[-_ ]?party\w*|assets?[-_]?licen[cs]e\w*)(\.\w+)?$/i.test(f) || /(^|\/)(assets?|art|sounds?|audio|music|fonts?|recursos)\/(licen[cs]e|readme)[\w.]*$/i.test(f) || /\.license$/.test(f) || /(^|\/)(REUSE\.toml|\.reuse\/dep5)$/.test(f))
  if (!creditos.length) return r('JU-REC-4', 'falta', `Hay ${j.recursos.length} imágenes, sonidos o fuentes y ningún archivo de créditos. Crea CREDITOS.md con autor y licencia de cada uno (o «hechos por mí»).`)
  const texto = creditos.map((f) => leer(j.dir, f) ?? '').join('\n').toLowerCase()
  if (/\b(all|todos?|todas?)\b[^\n]{0,60}\b(assets?|art|recursos|im[aá]genes|sonidos|sounds)\b|\bcc0\b[^\n]{0,30}(all|todo)|made by (me|us)|hech[oa]s? por (m[ií]|nosotros)/i.test(texto) || j.lista.some((f) => /REUSE\.toml|\.reuse\/dep5/.test(f))) return r('JU-REC-4', 'cumple', 'Los créditos cubren todos los recursos.')
  const sin = j.recursos.filter((f) => {
    const partes = f.toLowerCase().split('/')
    const base = partes.pop()!.replace(/\.\w+$/, '')
    return !texto.includes(base) && !partes.slice(-2).some((p) => p.length > 2 && texto.includes(p)) && !j.lista.includes(`${f}.license`)
  })
  return sin.length > j.recursos.length / 2 ? r('JU-REC-4', 'falta', `${sin.length} de ${j.recursos.length} recursos no aparecen en los créditos.`, sin) : r('JU-REC-4', 'cumple', `Hay créditos${sin.length ? ` (aunque ${sin.length} recursos no se nombran)` : ''}.`, sin)
}
function rec5(j: Juego): ReglaPerfil {
  if (!j.recursos.length) return r('JU-REC-5', 'sin-medir', 'No encontré imágenes ni sonidos.')
  const textos = [...j.codigo, ...j.escenas].map((c) => c.texto).join('\n') + j.lista.filter((f) => /\.(json|html|css|xml|txt|cfg|ini|atlas|plist|fnt)$/i.test(f)).slice(0, 500).map((f) => leer(j.dir, f, 256 * 1024) ?? '').join('\n')
  const dinamico = /load\s*\(\s*["'][^"']*%|\+\s*["']\.(png|ogg|wav)["']|\$\{[^}]+\}\.(png|ogg|wav)|f["'][^"']*\{[^}]+\}\.(png|ogg|wav)|glob\s*\(|listdir|DirAccess\.open|readdirSync|getDirectoryItems/
  const sin = j.recursos.filter((f) => {
    const nombre = f.slice(f.lastIndexOf('/') + 1)
    return !textos.includes(nombre) && !textos.includes(nombre.replace(/\.\w+$/, ''))
  })
  if (sin.length && dinamico.test(textos)) return r('JU-REC-5', 'sin-medir', `Arma nombres de archivo al vuelo (con variables o listando carpetas), así que no puedo saber si ${sin.length} recursos se usan.`)
  return sin.length ? r('JU-REC-5', 'falta', `${sin.length} de ${j.recursos.length} recursos no se nombran en ninguna parte. Si no se usan, sácalos.`, sin) : r('JU-REC-5', 'cumple', 'Todos los recursos se usan en algún lado.')
}

/** Las reglas de juegos que se miden leyendo archivos. */
export async function reglasJuegos(copia: string): Promise<ReglaPerfil[]> {
  const j = juego(copia)
  return [ren5(j), gua2(j), gua4(j), gua5(j), gua6(j), con1(j), con5(j), acc1(j), acc4(j), acc5(j), acc8(j), acc9(j), rec2(j), rec4(j), rec5(j)]
}
export { juego as leerJuego }
