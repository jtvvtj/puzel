/**
 * Juegos: las reglas de docs/reglas/juegos.md que se miden SOLO leyendo archivos (sin abrir el motor ni la pantalla):
 * nada pesado en cada cuadro, guardar la partida con cuidado, controles cambiables, accesibilidad declarada, tamaños y
 * licencias de los recursos. Lo que necesita jugar de verdad queda para la etapa pesada.
 */
import type { ReglaPerfil } from '../tipos'
import { bloqueSangria, buscar, constructor, fuentes, funcionesC, funcionesPy, hay, leer, listar, lugar, tamano, type Fuente } from './codigo'
import { closeSync, openSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { t } from '../../idioma'

const GAG = 'https://gameaccessibilityguidelines.com/full-list/'
const XAG = (n: number) => `https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/${n}`
export const META_JU = {
  'JU-REN-5': { get regla() { return t('perfiles-inversa-juegos.ju_ren_5.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_ren_5.porque') }, enlace: 'https://docs.godotengine.org/en/stable/tutorials/best_practices/logic_preferences.html' },
  'JU-GUA-2': { get regla() { return t('perfiles-inversa-juegos.ju_gua_2.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_gua_2.porque') }, enlace: 'https://github.com/luanti-org/luanti/blob/master/src/filesys.cpp' },
  'JU-GUA-4': { get regla() { return t('perfiles-inversa-juegos.ju_gua_4.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_gua_4.porque') }, enlace: 'https://github.com/CleverRaven/Cataclysm-DDA' },
  'JU-GUA-5': { get regla() { return t('perfiles-inversa-juegos.ju_gua_5.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_gua_5.porque') }, enlace: 'https://docs.godotengine.org/en/stable/tutorials/io/data_paths.html' },
  'JU-GUA-6': { get regla() { return t('perfiles-inversa-juegos.ju_gua_6.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_gua_6.porque') }, enlace: 'https://docs.python.org/3/library/pickle.html' },
  'JU-CON-1': { get regla() { return t('perfiles-inversa-juegos.ju_con_1.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_con_1.porque') }, enlace: XAG(107) },
  'JU-CON-5': { get regla() { return t('perfiles-inversa-juegos.ju_con_5.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_con_5.porque') }, enlace: XAG(107) },
  'JU-ACC-1': { get regla() { return t('perfiles-inversa-juegos.ju_acc_1.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_acc_1.porque') }, enlace: XAG(104) },
  'JU-ACC-4': { get regla() { return t('perfiles-inversa-juegos.ju_acc_4.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_acc_4.porque') }, enlace: XAG(103) },
  'JU-ACC-5': { get regla() { return t('perfiles-inversa-juegos.ju_acc_5.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_acc_5.porque') }, enlace: GAG },
  'JU-ACC-8': { get regla() { return t('perfiles-inversa-juegos.ju_acc_8.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_acc_8.porque') }, enlace: GAG },
  'JU-ACC-9': { get regla() { return t('perfiles-inversa-juegos.ju_acc_9.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_acc_9.porque') }, enlace: GAG },
  'JU-REC-2': { get regla() { return t('perfiles-inversa-juegos.ju_rec_2.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_rec_2.porque') }, enlace: 'https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_audio_samples.html' },
  'JU-REC-4': { get regla() { return t('perfiles-inversa-juegos.ju_rec_4.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_rec_4.porque') }, enlace: 'https://reuse.software/' },
  'JU-REC-5': { get regla() { return t('perfiles-inversa-juegos.ju_rec_5.regla') }, get porque() { return t('perfiles-inversa-juegos.ju_rec_5.porque') }, enlace: 'https://github.com/OpenTTD/OpenTTD/blob/master/.github/workflows/unused-strings.yml' },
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
      if (/^\s*while\s+(True|not\s+\w+|\w*(running|corriendo|jugando|playing)\w*)\s*:/.test(l) && /\.py$/.test(f.archivo)) fuera.push({ nombre: t('perfiles-inversa-juegos.bucle_principal'), archivo: f.archivo, linea: i + 1, cuerpo: bloqueSangria(f.limpio, i) })
      if (/^\s*function\s+love\.(update|draw)\s*\(/.test(l)) {
        let k = i + 1
        while (k < ls.length && !/^end\b/.test(ls[k]!)) k++
        fuera.push({ nombre: l.trim().slice(9).split('(')[0]!, archivo: f.archivo, linea: i + 1, cuerpo: ls.slice(i, k).join('\n') })
      }
    })
  }
  for (const f of c.filter((x) => /WindowShouldClose/.test(x.cuerpo))) fuera.push({ ...f, nombre: t('perfiles-inversa-juegos.bucle_principal') })
  return fuera
}
function ren5(j: Juego): ReglaPerfil {
  const fs = porCuadro(j)
  if (!fs.length) return r('JU-REN-5', 'sin-medir', t('perfiles-inversa-juegos.ju_ren_5.sin_funciones'))
  const PESADO = /\b(load|preload_resource|ResourceLoader\.load|FileAccess\.open|pygame\.image\.load|pygame\.font\.(Font|SysFont)|pygame\.mixer\.Sound|love\.graphics\.new(Image|Font)|love\.audio\.newSource|LoadTexture|LoadImage|LoadSound|LoadFont|Resources\.Load|this\.load\.\w+|open)\s*\(/
  const malos = fs.flatMap((f) => {
    const m = PESADO.exec(f.cuerpo)
    return m ? [t('perfiles-inversa-juegos.ju_ren_5.detalle', { archivo: f.archivo, renglon: f.linea + f.cuerpo.slice(0, m.index).split('\n').length - 1, que: m[0].replace(/\s*\($/, ''), funcion: f.nombre })] : []
  })
  return malos.length ? r('JU-REN-5', 'falta', t('perfiles-inversa-juegos.ju_ren_5.falta'), malos) : r('JU-REN-5', 'cumple', t('perfiles-inversa-juegos.ju_ren_5.cumple', { n: fs.length }))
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
  if (hay(j.codigo, /localStorage\.setItem|PlayerPrefs\.Set/) && !escrituras(j).length) return r('JU-GUA-2', 'cumple', t('perfiles-inversa-juegos.ju_gua_2.cumple_navegador'))
  const es = escrituras(j)
  if (!es.length) return r('JU-GUA-2', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_donde_guarda'))
  const renombra = hay(j.codigo, /DirAccess\.rename|rename_absolute|os\.replace|os\.rename|Path\([^)]*\)\.replace|\.replace\s*\(\s*\w*(tmp|temp)|File\.Replace|File\.Move|renameSync|love\.filesystem\.(remove|rename)|\.tmp['"]|\.bak['"]|backup|respaldo/i)
  return renombra ? r('JU-GUA-2', 'cumple', t('perfiles-inversa-juegos.ju_gua_2.cumple_renombra')) : r('JU-GUA-2', 'falta', t('perfiles-inversa-juegos.ju_gua_2.falta'), es.map(lugar))
}
function gua4(j: Juego): ReglaPerfil {
  const es = escrituras(j)
  const web = buscar(j.codigo, /localStorage\.setItem\s*\([^)]*(save|guard|partida|progress)/i)
  if (!es.length && !web.length) return r('JU-GUA-4', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_donde_guarda'))
  const archivos = new Set([...es, ...web].map((v) => v.archivo))
  const con = j.codigo.filter((c) => archivos.has(c.archivo)).some((c) => /["']?(save_?version|version|versi[oó]n|format_?version|schema)["']?\s*[:=]/i.test(c.limpio) || /\bSAVE_VERSION\b|\bVERSION\b/.test(c.limpio))
  return con ? r('JU-GUA-4', 'cumple', t('perfiles-inversa-juegos.ju_gua_4.cumple')) : r('JU-GUA-4', 'falta', t('perfiles-inversa-juegos.ju_gua_4.falta'), [...archivos])
}
function gua5(j: Juego): ReglaPerfil {
  const es = escrituras(j)
  if (!es.length) return r('JU-GUA-5', hay(j.codigo, /localStorage|PlayerPrefs|user:\/\//) ? 'cumple' : 'sin-medir', hay(j.codigo, /localStorage|PlayerPrefs|user:\/\//) ? t('perfiles-inversa-juegos.ju_gua_5.cumple_motor') : t('perfiles-inversa-juegos.no_encontre_donde_guarda'))
  const malos = es.filter((v) => /res:\/\/|__file__|os\.getcwd|['"]\.?\/?[\w-]+\.(json|sav|dat|save|txt)['"]|Application\.dataPath/.test(v.texto) && !/user:\/\//.test(v.texto))
  const bien = hay(j.codigo, /user:\/\/|platformdirs|appdirs|user_data_dir|APPDATA|XDG_DATA_HOME|expanduser|Path\.home|love\.filesystem|persistentDataPath|getSaveDirectory/)
  return malos.length && !bien ? r('JU-GUA-5', 'falta', t('perfiles-inversa-juegos.ju_gua_5.falta_carpeta_juego'), malos.map(lugar)) : malos.length ? r('JU-GUA-5', 'falta', t('perfiles-inversa-juegos.ju_gua_5.falta_algunas'), malos.map(lugar)) : r('JU-GUA-5', 'cumple', t('perfiles-inversa-juegos.ju_gua_5.cumple'))
}
function gua6(j: Juego): ReglaPerfil {
  const malos = buscar(j.codigo, /\bpickle\.loads?\s*\(|\bmarshal\.loads?\s*\(|\bshelve\.open\s*\(|\byaml\.load\s*\((?![^)]*SafeLoader)|\bstr_to_var\s*\(|\bbytes_to_var_with_objects\s*\(|get_var\s*\(\s*true\s*\)|\beval\s*\([^)]*(save|partida|localStorage|data)|BinaryFormatter\s*\(\s*\)\.Deserialize|\bloadstring\s*\(/i)
  if (!malos.length && !escrituras(j).length && !hay(j.codigo, /localStorage|PlayerPrefs/)) return r('JU-GUA-6', 'sin-medir', t('perfiles-inversa-juegos.ju_gua_6.sin'))
  return malos.length ? r('JU-GUA-6', 'falta', t('perfiles-inversa-juegos.ju_gua_6.falta'), malos.map(lugar)) : r('JU-GUA-6', 'cumple', t('perfiles-inversa-juegos.ju_gua_6.cumple'))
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
  if (!fijas.length && !hay(j.codigo, /is_action_|get_action_strength|Input\.get_(axis|vector)|pygame\.K_|love\.keyboard|IsKeyDown|GetKey|keydown|KeyCode/)) return r('JU-CON-1', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_teclado'))
  if (fijas.length && !remapeo) return r('JU-CON-1', 'falta', t('perfiles-inversa-juegos.ju_con_1.falta_fijas'), fijas.map(lugar))
  if (!remapeo) return r('JU-CON-1', 'falta', t('perfiles-inversa-juegos.ju_con_1.falta_remapeo'))
  return r('JU-CON-1', 'cumple', fijas.length ? t('perfiles-inversa-juegos.ju_con_1.cumple_fijas', { n: fijas.length }) : t('perfiles-inversa-juegos.ju_con_1.cumple'))
}
function con5(j: Juego): ReglaPerfil {
  const malos = [
    ...buscar(j.codigo, /Input\.is_action_pressed\s*\([^)]*\)\s*(?:and|&&)\s*Input\.is_action_(?:just_)?pressed\s*\(/),
    ...buscar(j.codigo, /keys\s*\[\s*pygame\.K_\w+\s*\]\s*and\s*keys\s*\[\s*pygame\.K_\w+\s*\]/),
    ...buscar(j.codigo, /isDown\s*\([^)]*\)\s*and\s*love\.keyboard\.isDown/),
    ...buscar(j.codigo, /IsKeyDown\s*\([^)]*\)\s*&&\s*IsKeyDown/),
  ]
  if (!hay(j.codigo, /is_action_|get_action_strength|pygame\.K_|isDown|IsKeyDown|GetKey/)) return r('JU-CON-5', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_teclado'))
  const alternativa = hay(j.codigo, /toggle|alternar|hold_?to|mantener/i)
  return malos.length && !alternativa ? r('JU-CON-5', 'falta', t('perfiles-inversa-juegos.ju_con_5.falta'), malos.map(lugar)) : r('JU-CON-5', 'cumple', t('perfiles-inversa-juegos.ju_con_5.cumple'))
}

const VOZ = /(^|\/)(voices?|voz|voces|vo|dialog(ue)?s?|dialogos?|narrat\w*|lines)\//i
function acc1(j: Juego): ReglaPerfil {
  const voces = j.recursos.filter((f) => AUD.test(f) && VOZ.test(f))
  if (!voces.length) return r('JU-ACC-1', 'sin-medir', t('perfiles-inversa-juegos.ju_acc_1.sin_voces'))
  const textos = [...j.lista.filter((f) => /\.(csv|po|pot|json|ya?ml|srt|vtt|translation|txt|tres|dialogue)$/i.test(f)).map((f) => leer(j.dir, f) ?? ''), ...j.codigo.map((c) => c.texto)].join('\n')
  const sin = voces.filter((v) => {
    const base = v.slice(v.lastIndexOf('/') + 1).replace(/\.\w+$/, '')
    return !textos.includes(base)
  })
  const opcion = /subtit|subt[ií]tulos|captions?/i.test(textos)
  if (sin.length) return r('JU-ACC-1', 'falta', t('perfiles-inversa-juegos.ju_acc_1.falta_texto', { sin: sin.length, total: voces.length }), sin)
  return opcion ? r('JU-ACC-1', 'cumple', t('perfiles-inversa-juegos.ju_acc_1.cumple')) : r('JU-ACC-1', 'falta', t('perfiles-inversa-juegos.ju_acc_1.falta_opcion'))
}
function acc4(j: Juego): ReglaPerfil {
  const avisos = buscar(j.codigo, /\b\w*(alarm|alert|alerta|warn\w*|danger|peligro|beep|timer_?(low|out)|low_?health|poca_?vida|hurt|dano|daño)\w*\b[^\n]*\.(play|Play)\s*\(|(play|Play)\w*\s*\([^)\n]*(alarm|alert|alerta|warn|danger|peligro|beep|low_?health|hurt)/i)
  if (!avisos.length) return r('JU-ACC-4', 'sin-medir', t('perfiles-inversa-juegos.ju_acc_4.sin_avisos'))
  const malos = avisos.filter((v) => {
    const f = j.codigo.find((c) => c.archivo === v.archivo)!
    const cerca = f.limpio.split('\n').slice(Math.max(0, v.linea - 6), v.linea + 5).join('\n')
    return !/flash|blink|parpade|shake|modulate|tint|color|visible|show|emit|particle|icon|label|text|anim|highlight|sprite|vignette|hud/i.test(cerca)
  })
  return malos.length ? r('JU-ACC-4', 'falta', t('perfiles-inversa-juegos.ju_acc_4.falta'), malos.map(lugar)) : r('JU-ACC-4', 'cumple', t('perfiles-inversa-juegos.ju_acc_4.cumple'))
}
function acc5(j: Juego): ReglaPerfil {
  if (!j.recursos.some((f) => AUD.test(f))) return r('JU-ACC-5', 'sin-medir', t('perfiles-inversa-juegos.ju_acc_5.sin_sonido'))
  const todo = [...j.codigo, ...j.escenas].map((c) => c.limpio).join('\n')
  const buses = (leer(j.dir, 'default_bus_layout.tres') ?? '').match(/bus\/\d+\/name/g)?.length ?? 0
  const separado = buses >= 2 || /set_bus_volume_(db|linear)[\s\S]{0,400}set_bus_volume_(db|linear)/.test(todo) || (/(music|musica|música)_?vol/i.test(todo) && /(sfx|effects?|efectos)_?vol/i.test(todo))
  return separado ? r('JU-ACC-5', 'cumple', t('perfiles-inversa-juegos.ju_acc_5.cumple')) : r('JU-ACC-5', 'falta', t('perfiles-inversa-juegos.ju_acc_5.falta'))
}
function acc8(j: Juego): ReglaPerfil {
  if (!j.codigo.length) return r('JU-ACC-8', 'sin-medir', t('perfiles-inversa-juegos.ju_acc_8.sin_codigo'))
  const todo = [...j.codigo, ...j.escenas].map((c) => c.texto).join('\n')
  return /difficult|dificultad|easy_?mode|modo_?f[aá]cil|assist_?mode|asistid|game_?speed|velocidad_?del_?juego|time_?scale\s*=\s*\w*(option|setting|opcion|ajuste)|invencib|invincib/i.test(todo) ? r('JU-ACC-8', 'cumple', t('perfiles-inversa-juegos.ju_acc_8.cumple')) : r('JU-ACC-8', 'falta', t('perfiles-inversa-juegos.ju_acc_8.falta'))
}
function acc9(j: Juego): ReglaPerfil {
  const dialogos = j.codigo.filter((c) => /dialog|di[aá]logo|subtit|conversation|message_?box|textbox|typewriter/i.test(c.archivo) || /class_name\s+\w*Dialog/i.test(c.limpio))
  if (!dialogos.length) return r('JU-ACC-9', 'sin-medir', t('perfiles-inversa-juegos.ju_acc_9.sin_dialogos'))
  const solos = buscar(dialogos, /create_timer\s*\([^)]*\)\.timeout|Timer\.new\(|\$Timer\.start|setTimeout\s*\(|pygame\.time\.set_timer|time\.sleep\s*\(|delayedCall\s*\(/)
  const espera = hay(dialogos, /ui_accept|is_action_just_pressed|_input\s*\(|_unhandled_input|KEYDOWN|keypressed|pointerdown|on\(\s*['"](keydown|pointerdown)/)
  return solos.length && !espera ? r('JU-ACC-9', 'falta', t('perfiles-inversa-juegos.ju_acc_9.falta'), solos.map(lugar)) : r('JU-ACC-9', 'cumple', t('perfiles-inversa-juegos.ju_acc_9.cumple'))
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
  if (!j.recursos.length) return r('JU-REC-2', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_imagenes_sonidos'))
  const malos: string[] = []
  for (const f of j.recursos.filter((x) => /\.(png|jpe?g|webp|gif)$/i.test(x))) {
    const m = medidasImagen(cabecera(j.dir, f))
    if (m && Math.max(...m) > 4096) malos.push(t('perfiles-inversa-juegos.ju_rec_2.imagen_grande', { archivo: f, ancho: m[0], alto: m[1] }))
  }
  for (const f of j.recursos.filter((x) => /\.wav$/i.test(x))) {
    const b = cabecera(j.dir, f, 64)
    const porSeg = b.length >= 32 ? b.readUInt32LE(28) : 0
    const seg = porSeg ? tamano(j.dir, f) / porSeg : 0
    if (seg > 30 || tamano(j.dir, f) > 10 * 1024 * 1024) malos.push(seg ? t('perfiles-inversa-juegos.ju_rec_2.wav_seg', { archivo: f, seg: Math.round(seg) }) : t('perfiles-inversa-juegos.ju_rec_2.wav_mb', { archivo: f, mb: Math.round(tamano(j.dir, f) / 1048576) }))
  }
  return malos.length ? r('JU-REC-2', 'falta', t('perfiles-inversa-juegos.ju_rec_2.falta'), malos) : r('JU-REC-2', 'cumple', t('perfiles-inversa-juegos.ju_rec_2.cumple', { n: j.recursos.length }))
}
function rec4(j: Juego): ReglaPerfil {
  if (!j.recursos.length) return r('JU-REC-4', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_imagenes_sonidos_fuentes'))
  const creditos = j.lista.filter((f) => /(^|\/)(credits?|cr[eé]ditos|attributions?|atribuci\w*|authors?|third[-_ ]?party\w*|assets?[-_]?licen[cs]e\w*)(\.\w+)?$/i.test(f) || /(^|\/)(assets?|art|sounds?|audio|music|fonts?|recursos)\/(licen[cs]e|readme)[\w.]*$/i.test(f) || /\.license$/.test(f) || /(^|\/)(REUSE\.toml|\.reuse\/dep5)$/.test(f))
  if (!creditos.length) return r('JU-REC-4', 'falta', t('perfiles-inversa-juegos.ju_rec_4.sin_creditos', { n: j.recursos.length }))
  const texto = creditos.map((f) => leer(j.dir, f) ?? '').join('\n').toLowerCase()
  if (/\b(all|todos?|todas?)\b[^\n]{0,60}\b(assets?|art|recursos|im[aá]genes|sonidos|sounds)\b|\bcc0\b[^\n]{0,30}(all|todo)|made by (me|us)|hech[oa]s? por (m[ií]|nosotros)/i.test(texto) || j.lista.some((f) => /REUSE\.toml|\.reuse\/dep5/.test(f))) return r('JU-REC-4', 'cumple', t('perfiles-inversa-juegos.ju_rec_4.cumple'))
  const sin = j.recursos.filter((f) => {
    const partes = f.toLowerCase().split('/')
    const base = partes.pop()!.replace(/\.\w+$/, '')
    return !texto.includes(base) && !partes.slice(-2).some((p) => p.length > 2 && texto.includes(p)) && !j.lista.includes(`${f}.license`)
  })
  return sin.length > j.recursos.length / 2 ? r('JU-REC-4', 'falta', t('perfiles-inversa-juegos.ju_rec_4.falta', { sin: sin.length, total: j.recursos.length }), sin) : r('JU-REC-4', 'cumple', sin.length ? t('perfiles-inversa-juegos.ju_rec_4.cumple_con_faltantes', { n: sin.length }) : t('perfiles-inversa-juegos.ju_rec_4.cumple_creditos'), sin)
}
function rec5(j: Juego): ReglaPerfil {
  if (!j.recursos.length) return r('JU-REC-5', 'sin-medir', t('perfiles-inversa-juegos.no_encontre_imagenes_sonidos'))
  const textos = [...j.codigo, ...j.escenas].map((c) => c.texto).join('\n') + j.lista.filter((f) => /\.(json|html|css|xml|txt|cfg|ini|atlas|plist|fnt)$/i.test(f)).slice(0, 500).map((f) => leer(j.dir, f, 256 * 1024) ?? '').join('\n')
  const dinamico = /load\s*\(\s*["'][^"']*%|\+\s*["']\.(png|ogg|wav)["']|\$\{[^}]+\}\.(png|ogg|wav)|f["'][^"']*\{[^}]+\}\.(png|ogg|wav)|glob\s*\(|listdir|DirAccess\.open|readdirSync|getDirectoryItems/
  const sin = j.recursos.filter((f) => {
    const nombre = f.slice(f.lastIndexOf('/') + 1)
    return !textos.includes(nombre) && !textos.includes(nombre.replace(/\.\w+$/, ''))
  })
  if (sin.length && dinamico.test(textos)) return r('JU-REC-5', 'sin-medir', t('perfiles-inversa-juegos.ju_rec_5.sin_medir', { n: sin.length }))
  return sin.length ? r('JU-REC-5', 'falta', t('perfiles-inversa-juegos.ju_rec_5.falta', { sin: sin.length, total: j.recursos.length }), sin) : r('JU-REC-5', 'cumple', t('perfiles-inversa-juegos.ju_rec_5.cumple'))
}

/** Las reglas de juegos que se miden leyendo archivos. */
export async function reglasJuegos(copia: string): Promise<ReglaPerfil[]> {
  const j = juego(copia)
  return [ren5(j), gua2(j), gua4(j), gua5(j), gua6(j), con1(j), con5(j), acc1(j), acc4(j), acc5(j), acc8(j), acc9(j), rec2(j), rec4(j), rec5(j)]
}
export { juego as leerJuego }
