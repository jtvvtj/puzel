/**
 * Lo que la IA puede hacer con la cuenta de Google de la persona, con las mismas reglas que el correo
 * (correo-herramientas.ts): leer pide permiso una vez por conversación y por servicio; crear, escribir y enviar preguntan
 * siempre, con todo a la vista, y se hace exactamente eso. Lo leído se entrega marcado como texto ajeno.
 * Solo aparecen las herramientas de lo que la persona permitió al conectar.
 *
 * Nuestra pregunta va siempre antes de llamar a Google: lo que cambia algo solo de ella (un borrador, una planilla que no
 * comparte, un correo a sí misma) Google lo hace sin preguntar. Si además pide su aprobación, se muestra igual, en Puzel.
 */
import type { CallToolResult, Tool } from '@modelcontextprotocol/sdk/types.js'
import { ajeno, bien, dia, HERRAMIENTAS_CORREO, loQuePaso, mal, NO, palabras, tamano, usarCorreo, YA_NO, type Accion, type Permisos, type Tema } from './correo-herramientas'
import { esDireccion, limpio, NoSirve, renglon } from './correo'
import { buscarDrive, crearEvento, escribirPlanilla, fichaPlanilla, gmail, guardarDrive, leerDrive, leerPlanilla, verAgenda, type Api, type Aprobar, type Celda, type Evento, type PermisosGoogle, type ServicioGoogle } from './google'

const LEE = { readOnlyHint: true }
const ESCRIBE = { destructiveHint: true }
const s = (description: string) => ({ type: 'string', description })
const HERRAMIENTAS: { de: ServicioGoogle; escribe?: true; t: Tool }[] = [
  // las del correo son las mismas, sin guardar adjuntos: el servidor de Google no los deja bajar
  ...HERRAMIENTAS_CORREO.filter((t) => t.name !== 'guardar_adjunto').map((t) => ({ de: 'correo' as const, ...(t.name === 'enviar' || t.name === 'borrador' ? { escribe: true as const } : {}), t: { ...t, name: `correo_${t.name}` } })),
  { de: 'agenda', t: { name: 'agenda_ver', description: 'Los eventos de la agenda de la persona entre dos días. Sin fechas, los próximos 7 días.', annotations: LEE, inputSchema: { type: 'object', properties: { desde: s('AAAA-MM-DD'), hasta: s('Hasta este día incluido, AAAA-MM-DD'), texto: s('Palabras que busca') } } } },
  { de: 'agenda', escribe: true, t: { name: 'agenda_crear', description: 'Crea un evento en la agenda. Puzel se lo muestra entero a la persona y ella decide cada vez. Con invitados, Google les manda un correo.', annotations: ESCRIBE, inputSchema: { type: 'object', properties: { titulo: { type: 'string' }, inicio: s('AAAA-MM-DDTHH:MM, o AAAA-MM-DD si es de día entero'), fin: s('Igual que inicio. En los de día entero, el último día incluido'), zona: s('Zona horaria, como America/Santiago. Sin esto, la de este computador'), lugar: { type: 'string' }, descripcion: { type: 'string' }, invitados: { type: 'array', items: { type: 'string' }, description: 'Direcciones de correo' } }, required: ['titulo', 'inicio', 'fin'] } } },
  { de: 'drive', t: { name: 'drive_buscar', description: 'Busca archivos en el Drive de la persona, por nombre y contenido, y entrega su id. Sin texto, los últimos cambiados.', annotations: LEE, inputSchema: { type: 'object', properties: { texto: { type: 'string' }, cuantos: { type: 'integer', minimum: 1, maximum: 25 } } } } },
  { de: 'drive', t: { name: 'drive_leer', description: 'Lee un documento de Drive como texto (documentos, presentaciones y planillas de Google, PDF, Office y archivos de texto).', annotations: LEE, inputSchema: { type: 'object', properties: { archivo: s('Su id o su enlace') }, required: ['archivo'] } } },
  { de: 'drive', t: { name: 'drive_guardar', description: 'Guarda en la app una copia de un archivo de Drive. Solo documentos, imágenes, sonido, video y datos; nunca escribe encima de otro.', inputSchema: { type: 'object', properties: { archivo: s('Su id o su enlace'), destino: s('Dónde, dentro de la app (public/logo.png). Sin esto queda en adjuntos/') }, required: ['archivo'] } } },
  { de: 'planillas', t: { name: 'planilla_leer', description: 'Lee una hoja de una planilla de Google.', annotations: LEE, inputSchema: { type: 'object', properties: { planilla: s('Su id o su enlace'), hoja: s('Nombre de la hoja. Sin esto, la primera'), rango: s('Como A1:F50. Sin esto, A1:Z200') }, required: ['planilla'] } } },
  { de: 'planillas', escribe: true, t: { name: 'planilla_escribir', description: 'Escribe filas en una planilla. Sin «celda» las agrega al final; con «celda» reemplaza lo que hay desde ahí. Puzel se lo muestra a la persona y ella decide cada vez. No acepta fórmulas ni vacía celdas.', annotations: ESCRIBE, inputSchema: { type: 'object', properties: { planilla: s('Su id o su enlace'), hoja: { type: 'string' }, celda: s('La primera celda que se reemplaza, como B2'), filas: { type: 'array', items: { type: 'array', items: { type: ['string', 'number', 'boolean'] } } } }, required: ['planilla', 'filas'] } } },
]
export const herramientasGoogle = (p: PermisosGoogle): Tool[] => HERRAMIENTAS.filter((h) => p[h.de] && (!h.escribe || p[h.de] === 'escribir')).map((h) => h.t)

/** La zona horaria de este computador: es la de la persona. */
const zonaDeAqui = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const MAX_INVITADOS = 20

/** Lo que pidió la IA → un evento revisado. Lo que la persona ve es esto mismo, y esto mismo se crea. */
export function eventoDe(x: Record<string, unknown>): Evento {
  const t = (k: string, n: number) => {
    if (x[k] !== undefined && typeof x[k] !== 'string') throw new NoSirve(`«${k}» va como texto.`)
    const r = limpio((x[k] as string) ?? '').split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n{4,}/g, '\n\n\n').trim()
    if (r.length > n) throw new NoSirve(`«${k}» es muy largo: hasta ${n} letras.`)
    return r
  }
  const titulo = t('titulo', 300).replace(/\s+/g, ' ')
  if (!titulo) throw new NoSirve('Falta el título del evento.')
  const [inicio, fin] = [t('inicio', 30), t('fin', 30)]
  const entero = /^\d{4}-\d{2}-\d{2}$/
  const todoElDia = entero.test(inicio) && entero.test(fin)
  const vale = (f: string) => !Number.isNaN(Date.parse(`${f}${todoElDia ? 'T00:00' : ''}:00Z`)) && new Date(`${f}${todoElDia ? 'T00:00' : ''}:00Z`).toISOString().startsWith(f)
  if ((!todoElDia && ![inicio, fin].every((f) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f))) || !vale(inicio) || !vale(fin)) throw new NoSirve('Las horas van así: 2026-12-31T15:30. Los eventos de día entero: 2026-12-31 en las dos.')
  if (fin < inicio || (!todoElDia && fin === inicio)) throw new NoSirve('El evento termina antes de empezar.')
  let zona = todoElDia ? '' : t('zona', 60) || zonaDeAqui()
  try {
    if (zona) zona = new Intl.DateTimeFormat('es', { timeZone: zona }).resolvedOptions().timeZone
  } catch {
    throw new NoSirve('Esa zona horaria no existe: usa una como America/Santiago.')
  }
  const invitados = x.invitados === undefined || x.invitados === null ? [] : x.invitados
  if (!Array.isArray(invitados) || !invitados.every(esDireccion) || invitados.length > MAX_INVITADOS) throw new NoSirve(`Los invitados van como una lista de direcciones simples, hasta ${MAX_INVITADOS}.`)
  return Object.freeze({ titulo, inicio, fin, zona, lugar: t('lugar', 500).replace(/\s+/g, ' '), descripcion: t('descripcion', 8000), invitados: Object.freeze([...new Set(invitados)]) as string[] })
}
const masDias = (f: string, n: number) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

const MAX_FILAS = 200
const MAX_COLUMNAS = 30
const MAX_LETRAS = 20_000
/** Lo que una planilla tomaría por fórmula. Una puede mandar datos afuera (IMPORTDATA, IMAGE…), y no se sabe si Google las deja como texto. */
const esFormula = (x: string) => /^\s*[=＝]/.test(x) || (/^\s*[+\-＋－]/.test(x) && !/^\s*[+-][\d\s().,/-]*%?\s*$/.test(x))
export function filasDe(x: unknown): Celda[][] {
  if (!Array.isArray(x) || !x.length || x.length > MAX_FILAS || !x.every((f) => Array.isArray(f) && f.length && f.length <= MAX_COLUMNAS)) throw new NoSirve(`«filas» es una lista de filas, y cada fila una lista de celdas. Hasta ${MAX_FILAS} filas y ${MAX_COLUMNAS} columnas por vez.`)
  let letras = 0
  return x.map((f: unknown[]) =>
    f.map((c) => {
      // un vacío explícito es '': null dejaría la celda como estaba, y no se vería así
      if (typeof c !== 'string' && typeof c !== 'boolean' && !(typeof c === 'number' && Number.isFinite(c))) throw new NoSirve('Cada celda es un texto, un número o verdadero/falso.')
      const y = typeof c === 'string' ? limpio(c) : c
      if (typeof y === 'string' && esFormula(y)) throw new NoSirve('Desde Puzel no se escriben fórmulas: ninguna celda puede empezar con «=», ni con «+» o «-» si no es un número. Dile a la persona que las ponga ella.')
      if ((letras += String(y).length) > MAX_LETRAS) throw new NoSirve('Es mucho para que la persona lo revise de una vez: hazlo en partes.')
      return y
    }),
  )
}
const aNumero = (l: string) => [...l].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0)
const aLetras = (n: number): string => (n ? aLetras(Math.floor((n - 1) / 26)) + String.fromCharCode(65 + ((n - 1) % 26)) : '')
/** Desde una celda y lo que se escribe, el rango justo: «B2» y 2×3 → «B2:D3». `parejas`: con filas de distinto largo no queda claro qué se reemplaza. */
export function rangoDesde(celda: unknown, filas: Celda[][], parejas = true): string {
  const m = /^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(String(celda).toUpperCase())
  if (!m) throw new NoSirve('«celda» va como B2.')
  if (parejas && filas.some((f) => f.length !== filas[0]!.length)) throw new NoSirve('Para reemplazar, todas las filas tienen que tener el mismo largo.')
  return `${m[0]}:${aLetras(aNumero(m[1]!) + Math.max(...filas.map((f) => f.length)) - 1)}${Number(m[2]) + filas.length - 1}`
}

/** Hace lo que pidió la IA. `permisosDe`: los permisos de cada servicio, que se preguntan aparte. */
export async function usarGoogle(que: string, x: Record<string, unknown>, permisos: PermisosGoogle, direccion: string, llamar: (aprobar: Aprobar) => Api, permisosDe: (tema: Tema) => Permisos): Promise<CallToolResult> {
  const h = HERRAMIENTAS.find((y) => y.t.name === que)
  if (!h || !herramientasGoogle(permisos).includes(h.t)) return mal('Esa herramienta no existe, o la persona no dio ese permiso al conectar su cuenta de Google.')
  const p = permisosDe(h.de)
  /** cada pedido mira de nuevo si la app sigue con acceso: la persona pudo quitarlo mientras se le preguntaba */
  const sigue = () => {
    if (!p.sigue()) throw new NoSirve(YA_NO)
  }
  const api = llamar(async (dice, muestra) => {
    if (!(await p.google(dice, muestra))) throw new NoSirve(NO)
    sigue()
  })
  const g: Api = (...a) => (sigue(), api(...a))
  if (h.de === 'correo') return usarCorreo(que.slice('correo_'.length), x, p, () => gmail(g, direccion))
  /** pregunta con todo a la vista, y devuelve si se puede */
  const pregunta = (a: Accion) => p.escribir(a)
  try {
    sigue()
    if (que === 'agenda_crear') {
      const e = eventoDe(x)
      if (!(await pregunta({ que: 'evento', ...e }))) return mal(NO)
      // para Google, el fin de un evento de día entero es el día siguiente
      await crearEvento(g, e, e.zona ? e.fin : masDias(e.fin, 1))
      return bien(`Creado en la agenda.${e.invitados.length ? ' Google les avisa a los invitados por correo.' : ''}`)
    }
    const filas = que === 'planilla_escribir' ? filasDe(x.filas) : []
    const pedida = que === 'planilla_escribir' && x.celda !== undefined && x.celda !== '' ? rangoDesde(x.celda, filas) : ''
    if (!(await p.leer())) return mal(NO)
    if (que === 'agenda_ver') {
      const hoy = new Date()
      const desde = dia(x.desde) ?? `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
      const hasta = dia(x.hasta) ?? masDias(desde, 6)
      const l = await verAgenda(g, { desde, hasta: masDias(hasta, 1), texto: palabras(x.texto), zona: zonaDeAqui() })
      if (!l.length) return bien(`No hay eventos entre el ${desde} y el ${hasta}.`)
      p.vio?.(l.flatMap((e) => [e.organiza, ...e.invitados]).filter(esDireccion).map((d) => d.toLowerCase()))
      return bien(`Entre el ${desde} y el ${hasta}:\n${ajeno(l.map((e) => [`${e.inicio} → ${e.fin} · ${e.titulo || '(sin título)'}`, e.lugar && `  Lugar: ${e.lugar}`, e.organiza && `  Organiza: ${e.organiza}`, e.invitados.length && `  Invitados: ${e.invitados.join(', ')}`, e.descripcion && `  ${e.descripcion.replace(/\n/g, '\n  ')}`].filter(Boolean).join('\n')).join('\n'), 'EVENTOS')}${l.length === 50 ? '\nPuede haber más: pide menos días.' : ''}`)
    }
    if (que === 'drive_buscar') {
      const l = await buscarDrive(g, palabras(x.texto), Number(x.cuantos) || 10)
      if (!l.length) return bien('No hay archivos así.')
      return bien(ajeno(l.map((f) => `id ${f.id} · ${f.cambio} · ${f.tipo}${f.tamano ? ` · ${tamano(f.tamano)}` : ''}\n  ${f.nombre}`).join('\n'), 'ARCHIVOS'))
    }
    if (que === 'drive_leer') {
      const f = await leerDrive(g, x.archivo)
      return bien(`${ajeno(`${f.nombre}\n\n${f.texto || '(vacío)'}`, 'ARCHIVO')}${f.recortado ? '\nEra muy largo y se cortó.' : ''}`)
    }
    if (que === 'drive_guardar') {
      const r = await guardarDrive(g, x.archivo, p.dir(), typeof x.destino === 'string' ? x.destino : '')
      return bien(`Guardado en la app (${tamano(r.tamano)}). Lo que trae lo pudo escribir otra persona.\n${ajeno(r.archivo, 'ARCHIVO')}`)
    }
    const f = await fichaPlanilla(g, x.planilla, x.hoja)
    if (que === 'planilla_leer') {
      const r = x.rango === undefined || x.rango === '' ? 'A1:Z200' : String(x.rango).toUpperCase()
      if (!/^[A-Z]{1,3}[1-9]\d{0,6}(:[A-Z]{1,3}[1-9]\d{0,6})?$/.test(r)) throw new NoSirve('«rango» va como A1:F50.')
      const v = await leerPlanilla(g, f.id, f.hoja, r)
      const t = v.map((l) => l.map((c) => renglon(c, 500)).join('\t')).join('\n')
      return bien(`Rango ${r}, columnas separadas por tabulaciones. La hoja tiene ${f.filas} filas.\n${ajeno(`Planilla: ${f.nombre}\nHojas: ${f.hojas.join(' | ')}\nHoja leída: ${renglon(f.hoja, 100)}\n\n${t.slice(0, MAX_LETRAS) || '(vacía)'}`, 'PLANILLA')}${t.length > MAX_LETRAS ? '\nEra muy largo y se cortó: pide un rango más chico.' : ''}`)
    }
    // «al final» lo calcula Puzel: así la persona ve dónde queda, y nunca cae sobre otra tabla de más abajo
    let rango = pedida
    let agrega = ''
    if (!pedida) {
      const todo = await leerPlanilla(g, f.id, f.hoja, '')
      const n = todo.findLastIndex((l) => l.some((c) => c.trim())) + 1
      if (n + filas.length <= f.filas) rango = rangoDesde(`A${n + 1}`, filas, false)
      // la hoja está llena: solo ahí se le piden filas nuevas a Google, y para eso tiene que reconocer la tabla
      else if (todo[n - 1]?.[0]?.trim()) agrega = `A${n}`
      else throw new NoSirve('La hoja está llena y no se sabe dónde seguir. Dile a la persona que le agregue filas, o elige una «celda».')
    }
    // reemplazar borra lo que había: la persona lo ve, y si alguien lo cambió mientras decidía, no se escribe
    const hay = async () => (rango ? await leerPlanilla(g, f.id, f.hoja, rango) : [])
    const antes = await hay()
    if (antes.flat().join('').length > MAX_LETRAS) throw new NoSirve('Lo que hay en ese lugar es muy largo para que la persona lo revise. Elige un pedazo más chico.')
    if (filas.some((l, i) => l.some((c, k) => typeof c === 'string' && !c.trim() && antes[i]?.[k]?.trim()))) throw new NoSirve('Desde Puzel no se vacían celdas que tienen algo. Dile a la persona que lo haga ella.')
    const a = { que: 'planilla' as const, id: f.id, nombre: f.nombre, hoja: f.hoja, rango, filas, antes: antes.map((l) => l.map(limpio)) }
    if (!(await pregunta(a))) return mal(NO)
    if (rango && JSON.stringify(await hay()) !== JSON.stringify(antes)) throw new NoSirve('La planilla cambió mientras la persona decidía, así que no se escribió nada. Léela de nuevo.')
    await escribirPlanilla(g, a, agrega)
    return bien(`Listo: ${filas.length} ${filas.length === 1 ? 'fila' : 'filas'} ${rango ? `en ${rango}` : 'al final'}.`)
  } catch (e) {
    return loQuePaso(e)
  }
}
