/**
 * Los comandos de Git como los de VS Code (extensions/git/src/commands.ts), con sus preguntas y textos exactos. Los usan
 * la vista, sus menús y la barra de estado. Cada uno habla con el motor por `useGit().hacer/intentar` (contrato scm/*).
 */
import { toast } from '@/components/ui'
import { t } from '@/lib/idioma'
import { leerScm } from './api'
import { elegir, pedirTexto, preguntar, type OpcionRapida } from './Emergentes'
import { textoError, todosLos, useGit } from './estado'
import { fechaLarga } from './linea-tiempo'
import type { Borrado, Cambio, EstadoScm, Rama, Stash } from './tipos'

const est = (id: string): EstadoScm | undefined => useGit.getState().de[id]
const hacer = (id: string, accion: string, cuerpo?: object) => useGit.getState().hacer(id, accion, cuerpo)
const nombre = (r: string) => r.slice(r.lastIndexOf('/') + 1)
const rutas = (xs: Cambio[]) => xs.map((c) => c.ruta)
/** Las que «todo» no toca (contrato: ni internos ni secretos). */
const comunes = (xs: Cambio[]) => xs.filter((c) => !c.interno && !c.secreto)

// ── Almacenar, quitar, descartar ─────────────────────────────────────────────────────────────────────────────────────
export const almacenar = (id: string, xs?: Cambio[]) => hacer(id, 'almacenar', xs ? { rutas: rutas(xs.filter((c) => !c.secreto)) } : {})
export const quitar = (id: string, xs?: Cambio[]) => hacer(id, 'quitar', xs ? { rutas: rutas(xs) } : {})
export const ignorar = (id: string, xs: Cambio[]) => hacer(id, 'ignorar', { rutas: rutas(xs.filter((c) => !c.interno)) })

/** git.clean / git.cleanAll: pregunta como VS Code según sean seguidos, sin seguir o borrados. */
export async function descartar(id: string, xs: Cambio[] | 'todos') {
  const todos = xs === 'todos'
  const lista = todos ? comunes([...(est(id)?.grupos.arbol ?? []), ...(est(id)?.grupos.sinSeguir ?? [])]) : xs.filter((c) => c.grupo === 'arbol' || c.grupo === 'sinSeguir')
  if (!lista.length) return
  const nuevos = lista.filter((c) => c.estado === 'UNTRACKED' || c.estado === 'IGNORED')
  const seguidos = lista.filter((c) => !nuevos.includes(c))
  const detalle = t('pantalla-scm.dialogo.puntos')
  let elegidos = lista
  if (!nuevos.length) {
    const borrados = seguidos.every((c) => c.estado === 'DELETED')
    const uno = seguidos.length === 1
    const msj = borrados
      ? uno ? t('pantalla-scm.dialogo.restaurar_uno', { nombre: nombre(seguidos[0]!.ruta) }) : t('pantalla-scm.dialogo.restaurar_varios', { n: seguidos.length })
      : uno ? t('pantalla-scm.dialogo.descartar_uno', { nombre: nombre(seguidos[0]!.ruta) }) : t('pantalla-scm.dialogo.descartar_varios', { n: seguidos.length })
    const boton = borrados
      ? uno ? t('pantalla-scm.dialogo.boton_restaurar_uno') : t('pantalla-scm.dialogo.boton_restaurar_varios', { n: seguidos.length })
      : uno ? t('pantalla-scm.dialogo.boton_descartar_uno') : t('pantalla-scm.dialogo.boton_descartar_varios', { n: seguidos.length })
    if ((await preguntar(msj, [boton], detalle)) !== 0) return
  } else if (!seguidos.length) {
    const uno = nuevos.length === 1
    const msj = uno ? t('pantalla-scm.dialogo.borrar_nuevo_uno', { nombre: nombre(nuevos[0]!.ruta) }) : t('pantalla-scm.dialogo.borrar_nuevos_varios', { n: nuevos.length })
    if ((await preguntar(msj, [uno ? t('pantalla-scm.dialogo.boton_borrar_uno') : t('pantalla-scm.dialogo.boton_borrar_varios', { n: nuevos.length })], detalle)) !== 0) return
  } else {
    const msjNuevos = nuevos.length === 1 ? t('pantalla-scm.dialogo.borrar_nuevo_uno', { nombre: nombre(nuevos[0]!.ruta) }) : t('pantalla-scm.dialogo.borrar_nuevos_varios', { n: nuevos.length })
    const msjSeguidos = seguidos.length === 1 ? t('pantalla-scm.dialogo.mixto_uno', { nombre: nombre(seguidos[0]!.ruta) }) : t('pantalla-scm.dialogo.mixto_varios', { n: seguidos.length })
    const bSeguidos = seguidos.length === 1 ? t('pantalla-scm.dialogo.boton_seguidos_uno') : t('pantalla-scm.dialogo.boton_seguidos_varios', { n: seguidos.length })
    const i = await preguntar(`${msjNuevos}\n\n${msjSeguidos}`, [bSeguidos, t('pantalla-scm.dialogo.boton_descartar_varios', { n: lista.length })], detalle)
    if (i < 0) return
    if (i === 0) elegidos = seguidos
  }
  await hacer(id, 'descartar', todos && elegidos === lista ? {} : { rutas: rutas(elegidos) })
}

// ── Confirmar ────────────────────────────────────────────────────────────────────────────────────────────────────────
const CLAVE_SMART = 'puzel-scm-confirmar-todo'
export interface OpcionesConfirmar { todo?: boolean; soloAlmacenados?: boolean; enmendar?: boolean; despues?: 'subir' | 'sincronizar' }
/** git.commit y sus variantes. Devuelve true si se confirmó (para borrar el mensaje). */
export async function confirmar(id: string, mensaje: string, o: OpcionesConfirmar = {}): Promise<boolean> {
  const e = est(id)
  if (!e) return false
  const almacenados = e.grupos.indice.length
  const resto = comunes([...e.grupos.arbol, ...e.grupos.sinSeguir])
  let todo = !!o.todo
  if (e.grupos.merge.length && !e.operacion) return false
  if (!o.enmendar && !e.operacion) {
    if (!almacenados && (o.soloAlmacenados || !resto.length)) return (toast(t('pantalla-scm.dialogo.sin_cambios')), false)
    if (!almacenados && !todo) {
      const pref = localStorage.getItem(CLAVE_SMART)
      if (pref === 'nunca') return (toast(t('pantalla-scm.dialogo.sin_cambios')), false)
      if (pref !== 'siempre') {
        const i = await preguntar(t('pantalla-scm.dialogo.sin_almacenados'), [t('pantalla-scm.dialogo.si'), t('pantalla-scm.dialogo.siempre'), t('pantalla-scm.dialogo.nunca')])
        if (i < 0) return false
        if (i === 1) localStorage.setItem(CLAVE_SMART, 'siempre')
        if (i === 2) return (localStorage.setItem(CLAVE_SMART, 'nunca'), false)
      }
      todo = true
    }
  }
  let m = mensaje.trim()
  if (!m && !o.enmendar) {
    const x = await pedirTexto({ placeholder: e.rama ? t('pantalla-scm.entrada.placeholder', { rama: e.rama }).replace(/\s*\(.*\)$/, '') : t('pantalla-scm.elegir.mensaje'), prompt: t('pantalla-scm.elegir.mensaje') })
    if (!x) return false
    m = x
  }
  const g = useGit.getState()
  try {
    await g.intentar(id, 'confirmar', { mensaje: m, ...(todo ? { todo: true } : {}), ...(o.enmendar ? { enmendar: true } : {}) })
  } catch (x) {
    toast(textoError(x))
    return false
  }
  if (o.despues) await hacer(id, o.despues)
  return true
}
export const deshacer = (id: string) => hacer(id, 'deshacer-confirmacion')
export const abortar = (id: string) => hacer(id, 'abortar')

// ── Sincronizar, publicar, traer ─────────────────────────────────────────────────────────────────────────────────────
/** Lo que se hace cuando no hay remotos: Puzel ofrece crear el repositorio en GitHub (el «publicador» de VS Code). */
export const useGithub = (() => {
  let abrir: (() => void) | null = null
  let pendiente = false
  return {
    poner: (f: (() => void) | null) => {
      abrir = f
      if (f && pendiente) (pendiente = false, f())
    },
    abrir: () => (abrir ? abrir() : void (pendiente = true)),
  }
})()
export async function publicar(id: string) {
  const e = est(id)
  if (!e?.remotos.length) return useGithub.abrir()
  let remoto = e.remotos[0]!.nombre
  if (e.remotos.length > 1) {
    const r = await elegir(t('pantalla-scm.elegir.publicar_remoto', { rama: e.rama ?? '' }), e.remotos.map((x) => ({ id: x.nombre, texto: x.nombre, descripcion: x.url, icono: 'cloud', valor: x.nombre })))
    if (!r) return
    remoto = r.valor
  }
  await hacer(id, 'publicar', { remoto })
}
export async function sincronizar(id: string) {
  const e = est(id)
  if (!e) return
  if (!e.upstream) return publicar(id)
  await hacer(id, 'sincronizar')
}
export const extraer = (id: string, rebase = false) => hacer(id, 'bajar', rebase ? { rebase: true } : {})
export const insertar = (id: string) => (est(id)?.upstream ? hacer(id, 'subir') : publicar(id))
export const capturar = (id: string, o: { todos?: boolean; podar?: boolean } = {}) => hacer(id, 'traer', o)

// ── Ramas ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const leerRamas = async (id: string) => {
  try {
    return (await leerScm<{ ramas: Rama[] }>(id, 'ramas')).ramas
  } catch (x) {
    toast(textoError(x))
    return null
  }
}
const corto = (h: string) => h.slice(0, 7)
const icono = (r: Rama) => (r.tipo === 'remota' ? 'cloud' : r.tipo === 'etiqueta' ? 'tag' : 'git-branch')
function opcionRama(r: Rama): OpcionRapida<Rama> {
  const descripcion = r.tipo === 'local' ? (typeof r.adelante === 'number' && typeof r.atras === 'number' && r.upstream ? `${r.atras}↓ ${r.adelante}↑` : corto(r.hash)) : r.tipo === 'remota' ? t('pantalla-scm.elegir.remota_en', { hash: corto(r.hash) }) : t('pantalla-scm.elegir.etiqueta_en', { hash: corto(r.hash) })
  return { id: r.completo, texto: r.nombre, icono: icono(r), descripcion, valor: r }
}
const conSeparadores = (rs: Rama[]): OpcionRapida<Rama>[] => {
  const out: OpcionRapida<Rama>[] = []
  for (const [tipo, sep] of [['local', t('pantalla-scm.elegir.ramas')], ['remota', t('pantalla-scm.elegir.ramas_remotas')], ['etiqueta', t('pantalla-scm.elegir.etiquetas')]] as const) {
    rs.filter((r) => r.tipo === tipo && !/\/HEAD$/.test(r.nombre)).forEach((r, i) => out.push({ ...opcionRama(r), ...(i === 0 ? { separador: sep } : {}) }))
  }
  return out
}
const validarRama = (existentes: string[]) => (v: string) => {
  const n = v.trim().replace(/\s+/g, '-')
  if (!n) return undefined
  if (existentes.includes(n)) return t('pantalla-scm.elegir.rama_existe', { nombre: n })
  if (/^[-/.]|[/.]$|\.\.|[~^:?*[\\\0-\x1f\x7f]|@\{|\.lock$|\/\//.test(n)) return t('pantalla-scm.elegir.rama_invalida')
  return undefined
}
async function pedirNombreRama(existentes: string[], valor = '') {
  const v = await pedirTexto({ placeholder: t('pantalla-scm.elegir.nombre_rama'), prompt: t('pantalla-scm.elegir.nombre_rama_prompt'), valor, validar: validarRama(existentes) })
  return v?.replace(/\s+/g, '-')
}
export async function crearRama(id: string, valor = '', desde = false) {
  const rs = (await leerRamas(id)) ?? []
  let base: string | undefined
  if (desde) {
    const r = await elegir(t('pantalla-scm.elegir.ref_desde'), conSeparadores(rs))
    if (!r) return
    base = r.valor.nombre
  }
  const n = await pedirNombreRama(rs.filter((r) => r.tipo === 'local').map((r) => r.nombre), valor)
  if (n) await hacer(id, 'rama-crear', { nombre: n, ...(base ? { desde: base } : {}) })
}
/** git.checkout: el selector de ramas, con «Crear nueva rama…» y compañía arriba. */
export async function desproteger(id: string) {
  const rs = await leerRamas(id)
  if (!rs) return
  type V = Rama | 'crear' | 'desde' | 'separado'
  const cmds: OpcionRapida<V>[] = [
    { id: '+crear', texto: t('pantalla-scm.elegir.crear_rama'), icono: 'plus', valor: 'crear', siempre: true },
    { id: '+desde', texto: t('pantalla-scm.elegir.crear_rama_desde'), icono: 'plus', valor: 'desde', siempre: true },
    { id: '+separado', texto: t('pantalla-scm.elegir.separado'), icono: 'debug-disconnect', valor: 'separado', siempre: true },
  ]
  const r = await elegir<V>(t('pantalla-scm.elegir.rama'), [...cmds, ...(conSeparadores(rs) as OpcionRapida<V>[])])
  if (!r) return
  if (r.valor === 'crear') return crearRama(id, r.texto)
  if (r.valor === 'desde') return crearRama(id, r.texto, true)
  if (r.valor === 'separado') {
    const x = await elegir(t('pantalla-scm.elegir.rama_separado'), conSeparadores(rs.filter((y) => y.tipo !== 'etiqueta')))
    if (x) await hacer(id, 'rama-cambiar', { nombre: x.valor.hash || x.valor.nombre, separar: true })
    return
  }
  const rama = r.valor
  if (rama.actual) return
  await hacer(id, 'rama-cambiar', { nombre: rama.nombre, ...(rama.tipo === 'remota' ? { remota: true } : {}) })
}
export async function renombrarRama(id: string) {
  const e = est(id)
  if (!e?.rama) return
  const rs = (await leerRamas(id)) ?? []
  const n = await pedirNombreRama(rs.filter((r) => r.tipo === 'local' && r.nombre !== e.rama).map((r) => r.nombre), e.rama)
  if (n && n !== e.rama) await hacer(id, 'rama-renombrar', { nombre: e.rama, nuevo: n })
}
export async function borrarRama(id: string, remota = false) {
  const rs = await leerRamas(id)
  if (!rs) return
  const xs = rs.filter((r) => (remota ? r.tipo === 'remota' && !/\/HEAD$/.test(r.nombre) : r.tipo === 'local' && !r.actual))
  const r = await elegir(remota ? t('pantalla-scm.elegir.rama_remota_borrar') : t('pantalla-scm.elegir.rama_borrar'), xs.map(opcionRama))
  if (!r) return
  if (remota) return void (await hacer(id, 'rama-borrar-remota', { remoto: r.valor.remoto ?? r.valor.nombre.split('/')[0], nombre: r.valor.nombre.slice((r.valor.remoto ?? r.valor.nombre.split('/')[0]!).length + 1) }))
  try {
    await useGit.getState().intentar(id, 'rama-borrar', { nombre: r.valor.nombre })
  } catch (x) {
    // sin fusionar: VS Code pregunta si borrar igual
    if ((await preguntar(t('pantalla-scm.elegir.no_fusionada', { nombre: r.valor.nombre }), [t('pantalla-scm.elegir.borrar_rama_boton')], textoError(x))) !== 0) return
    if (!(await hacer(id, 'rama-borrar', { nombre: r.valor.nombre, forzar: true }))) return
  }
  ofrecerRecuperar(id, t('pantalla-scm.recuperar.rama_borrada', { nombre: r.valor.nombre }), (b) => b.tipo === 'rama' && b.nombre === r.valor.nombre)
}
export async function combinar(id: string) {
  const rs = await leerRamas(id)
  if (!rs) return
  const r = await elegir(t('pantalla-scm.elegir.fusionar_desde'), conSeparadores(rs.filter((x) => !x.actual)))
  if (r) await hacer(id, 'fusionar', { nombre: r.valor.nombre })
}

// ── Remotos ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function agregarRemoto(id: string) {
  const url = await pedirTexto({ placeholder: 'https://github.com/…/….git', prompt: t('pantalla-scm.elegir.remoto_url'), validar: (v) => (v.trim() && !/^(https:\/\/|ssh:\/\/|git@)\S+$/.test(v.trim()) ? t('pantalla-scm.elegir.remoto_url') : undefined) })
  if (!url) return
  const existentes = est(id)?.remotos.map((r) => r.nombre) ?? []
  const n = await pedirTexto({ placeholder: t('pantalla-scm.elegir.remoto_nombre'), prompt: t('pantalla-scm.elegir.remoto_prompt'), valor: existentes.includes('origin') ? '' : 'origin', validar: (v) => (existentes.includes(v.trim()) ? t('pantalla-scm.elegir.remoto_existe', { nombre: v.trim() }) : undefined) })
  if (n) await hacer(id, 'remoto-agregar', { nombre: n, url })
}

// ── Guardar provisionalmente (stash) ─────────────────────────────────────────────────────────────────────────────────
export async function guardar(id: string, o: { incluirNuevos?: boolean; soloAlmacenados?: boolean } = {}) {
  const e = est(id)
  const hay = o.soloAlmacenados ? e?.grupos.indice.length : comunes(todosLos(e)).length
  if (!hay) return void toast(t('pantalla-scm.elegir.sin_cambios_stash'))
  const m = await pedirTexto({ placeholder: t('pantalla-scm.elegir.stash_mensaje'), prompt: t('pantalla-scm.elegir.stash_mensaje_prompt'), vacio: true })
  if (m === undefined) return
  await hacer(id, 'stash-guardar', { mensaje: m, incluirNuevos: o.incluirNuevos ?? false, ...(o.soloAlmacenados ? { soloAlmacenados: true } : {}) })
}
async function elegirStash(id: string, placeholder: string): Promise<Stash | undefined> {
  let ss: Stash[] = []
  try {
    ss = (await leerScm<{ stashes: Stash[] }>(id, 'stashes')).stashes
  } catch (x) {
    return void toast(textoError(x))
  }
  if (!ss.length) return void toast(t('pantalla-scm.elegir.sin_stashes'))
  const r = await elegir(placeholder, ss.map((s) => ({ id: s.ref, texto: `#${s.indice}: ${s.mensaje}`, descripcion: s.rama, icono: 'archive', valor: s })))
  return r?.valor
}
export async function usarStash(id: string, como: 'aplicar' | 'sacar' | 'borrar', ultimo = false) {
  if (ultimo) return void (await hacer(id, como === 'aplicar' ? 'stash-aplicar' : 'stash-sacar', { indice: 0 }))
  const s = await elegirStash(id, t(`pantalla-scm.elegir.stash_${como}`))
  if (!s) return
  if (como === 'borrar' && (await preguntar(t('pantalla-scm.dialogo.drop_uno', { nombre: `#${s.indice}: ${s.mensaje}` }), [t('pantalla-scm.dialogo.si')])) !== 0) return
  const ok = await hacer(id, como === 'aplicar' ? 'stash-aplicar' : como === 'sacar' ? 'stash-sacar' : 'stash-borrar', { indice: s.indice })
  if (ok && como === 'borrar') ofrecerRecuperar(id, t('pantalla-scm.recuperar.stash_borrado', { nombre: s.mensaje || s.ref }), (b) => b.tipo === 'stash' && b.hash === s.hash)
}
export async function borrarTodosLosStash(id: string) {
  const n = est(id)?.stashes ?? 0
  if (!n) return void toast(t('pantalla-scm.elegir.sin_stashes'))
  if ((await preguntar(n === 1 ? t('pantalla-scm.dialogo.drop_todos_uno') : t('pantalla-scm.dialogo.drop_todos', { n }), [t('pantalla-scm.dialogo.si')])) !== 0) return
  // de atrás para adelante, para que los índices no se corran
  for (let i = n - 1; i >= 0; i--) if (!(await hacer(id, 'stash-borrar', { indice: i }))) return
  toast(t('pantalla-scm.recuperar.stashes_borrados', { n }), { label: t('pantalla-scm.recuperar.boton'), onClick: () => void recuperarBorrado(id) }, 10_000)
}

// ── Recuperar lo borrado (el motor guarda las ramas y stashes eliminados: scm/borrados) ───────────────────────────────
const leerBorrados = async (id: string): Promise<Borrado[] | undefined> => {
  try {
    return (await leerScm<{ borrados: Borrado[] }>(id, 'borrados')).borrados
  } catch (x) {
    return void toast(textoError(x))
  }
}
async function recuperarEste(id: string, b: Borrado) {
  if (await hacer(id, 'recuperar', { id: b.id })) toast(t('pantalla-scm.recuperar.listo', { nombre: b.tipo === 'rama' ? b.nombre : b.mensaje.replace(/^On [^:]*: /, '') }))
}
/** Después de borrar: un aviso con «Recuperar», por si fue sin querer. */
function ofrecerRecuperar(id: string, texto: string, cual: (b: Borrado) => boolean) {
  toast(texto, { label: t('pantalla-scm.recuperar.boton'), onClick: () => void leerBorrados(id).then((bs) => { const b = bs?.find(cual); if (b) void recuperarEste(id, b) }) }, 10_000)
}
/** «Recuperar lo eliminado...»: elegir una rama o un stash borrado y volver a ponerlo. */
export async function recuperarBorrado(id: string) {
  const bs = await leerBorrados(id)
  if (!bs) return
  if (!bs.length) return void toast(t('pantalla-scm.recuperar.nada'))
  const r = await elegir(t('pantalla-scm.recuperar.elegir'), bs.map((b) => ({
    id: b.id,
    texto: b.tipo === 'rama' ? b.nombre : b.mensaje.replace(/^On [^:]*: /, '') || b.nombre,
    descripcion: `${b.tipo === 'rama' ? t('pantalla-scm.recuperar.tipo_rama') : t('pantalla-scm.recuperar.tipo_stash')} · ${b.hash.slice(0, 7)} · ${fechaLarga(Date.parse(b.cuando))}`,
    icono: b.tipo === 'rama' ? 'git-branch' : 'archive',
    valor: b,
  })))
  if (r) await recuperarEste(id, r.valor)
}

// ── Etiquetas ────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function crearEtiqueta(id: string) {
  const n = await pedirTexto({ placeholder: t('pantalla-scm.elegir.etiqueta_nombre'), prompt: t('pantalla-scm.elegir.etiqueta_prompt'), validar: (v) => (/[\s~^:?*[\\]|\.\.|^[-.]|\.lock$/.test(v.trim()) ? t('pantalla-scm.elegir.rama_invalida') : undefined) })
  if (!n) return
  const m = await pedirTexto({ placeholder: t('pantalla-scm.elegir.mensaje'), prompt: t('pantalla-scm.elegir.etiqueta_mensaje_prompt'), vacio: true })
  if (m === undefined) return
  await hacer(id, 'etiqueta-crear', { nombre: n, ...(m ? { mensaje: m } : {}) })
}
