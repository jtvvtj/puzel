/**
 * «Terminar» en columnas (diseño B): de los datos reales del motor (/falta, /agregar, /publicar y el catálogo de
 * /conexiones) arma las tareas de cada columna, su estado, el ícono que la representa y los servicios que se pueden
 * elegir. Sin React, para probarlo solo (terminar-tareas.test.ts).
 */
import type { Detalle } from '@/lib/taller'

export type Estado = 'lista' | 'ahora' | 'falta' | 'cerrada'
/** El dibujo del cuadro de 34 px de cada tarea (Terminar.tsx lo traduce a un ícono de lucide o al logo de GitHub). */
export type Figura =
  | 'app' | 'prueba' | 'tablet' | 'celular' | 'computador' | 'fotos' | 'textos' | 'github' | 'correo' | 'tarjeta' | 'conexion'
  | 'nube' | 'subir' | 'disco' | 'claves' | 'ia' | 'probar' | 'respaldos'
  | 'aviso' | 'idiomas' | 'buscar' | 'compartir' | 'calendario' | 'mensajes' | 'estrella' | 'envio' | 'oscuro' | 'letra' | 'ordenar' | 'idea'
/** Qué servicios se ofrecen como chips con su logo. */
export type Servicios = { tipo: 'correo' | 'pagos' | 'cobrar' } | { tipo: 'conexion'; id: string }

export interface PasoFalta { id: string; titulo: string; porque: string; listo: boolean; hacer?: string; conexion?: string }
export interface TareaPaso { paso: PasoFalta; estado: Estado; figura: Figura; servicios?: Servicios }

/** En qué pantalla se vio el detalle, por el «dónde» en simple (viene en el idioma de la pantalla). */
export function lugarDe(donde: string): 'tablet' | 'celular' | 'computador' {
  if (/tablet|平板/i.test(donde)) return 'tablet'
  if (/celular|phone|m[oó]vil|手机/i.test(donde)) return 'celular'
  return 'computador'
}

/** El ícono de un paso de lo obligatorio. */
export function figuraDePaso(p: Pick<PasoFalta, 'id'>, detalles: Detalle[] = []): Figura {
  if (p.id === 'detalles') return detalles[0] ? lugarDe(detalles[0].donde) : 'tablet'
  if (p.id.startsWith('conexion-')) return 'conexion'
  const f: Record<string, Figura> = { hecha: 'app', probada: 'prueba', fotos: 'fotos', textos: 'textos', copia: 'github', correos: 'correo', pagos: 'tarjeta', publicar: 'nube' }
  return f[p.id] ?? 'idea'
}

/**
 * Lo obligatorio: los pasos de /falta menos «publicar», que es la columna de internet. El primero sin hacer es «ahora».
 * `listos`/`total` son los de la barra («2/5 obligatorias»).
 */
export function obligatorio(pasos: PasoFalta[], detalles: Detalle[] = []) {
  const lista = pasos.filter((p) => p.id !== 'publicar')
  const sigue = lista.find((p) => !p.listo) ?? null
  const tareas: TareaPaso[] = lista.map((p) => {
    const servicios: Servicios | undefined = p.id === 'correos' ? { tipo: 'correo' } : p.id === 'pagos' ? { tipo: 'pagos' } : p.conexion ? { tipo: 'conexion', id: p.conexion } : undefined
    return { paso: p, estado: p.listo ? 'lista' : p === sigue ? 'ahora' : 'falta', figura: figuraDePaso(p, detalles), ...(servicios ? { servicios } : {}) }
  })
  return { tareas, sigue, listos: lista.filter((p) => p.listo).length, total: lista.length, pendientes: lista.length - lista.filter((p) => p.listo).length }
}

const fold = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
/** El ícono de una idea de «lo que tienen las apps grandes» (los nombres vienen de data/reglas/referencias.json). */
export function figuraDeIdea(nombre: string): Figura {
  const n = fold(nombre)
  const reglas: [RegExp, Figura][] = [
    [/idioma|subtitulo|tradu|language|语言/, 'idiomas'],
    [/modo oscuro|dark mode|深色/, 'oscuro'],
    [/letra|font|字体/, 'letra'],
    [/aviso|alerta|recordatorio|notifica|boletin|newsletter|reminder|提醒|通知/, 'aviso'],
    [/pago|propina|cupon|abono|plan\b|boleta|factura|cobr|payment|tip\b|coupon|支付|付款/, 'tarjeta'],
    [/busca|search|搜索/, 'buscar'],
    [/compartir|enlace|invitar|share|link|分享/, 'compartir'],
    [/calendario|agenda|hora|cita|calendar|日历/, 'calendario'],
    [/mensaje|chat|conversacion|comentario|responder|escribiendo|message|comment|消息|评论/, 'mensajes'],
    [/resena|puntaje|calific|me gusta|favorito|reaccion|ranking|review|rating|like|评价/, 'estrella'],
    [/envio|reparte|llegada|entrega|mapa|direccion|shipping|delivery|map|配送/, 'envio'],
    [/foto|album|miniatura|galeria|imagen|archivo|photo|image|图片/, 'fotos'],
  ]
  return reglas.find(([re]) => re.test(n))?.[1] ?? 'idea'
}
/** Las ideas de cobrar ofrecen los servicios de pago de la Tienda. */
export const esDeCobrar = (nombre: string) => figuraDeIdea(nombre) === 'tarjeta' && /pago|propina|abono|cobr|payment|tip\b|支付|付款/.test(fold(nombre))

/** El ícono de cada paso de «ponerla en internet» (ids del motor: taller.publicar). */
export function figuraDePublicar(id: string | undefined): Figura {
  const f: Record<string, Figura> = { lugar: 'nube', subir: 'subir', disco: 'disco', claves: 'claves', correos: 'correo', pagos: 'tarjeta', ia: 'ia', probar: 'probar', respaldos: 'respaldos' }
  return (id && f[id]) || 'nube'
}
export function serviciosDePublicar(id: string | undefined): Servicios | undefined {
  return id === 'correos' ? { tipo: 'correo' } : id === 'pagos' ? { tipo: 'pagos' } : undefined
}

// ---------------------------------------------------------------- servicios (chips con logo)
export interface ConexionCorta { id: string; nombre: string; categoria: string; paises: string[]; icono?: string | null; icono_tono?: 'oscuro' | 'claro' | null }
/** «Resend (correo)» → «Resend»; «Transbank Webpay Plus» queda igual. */
export const nombreCorto = (n: string) => n.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+[–—].*$/, '').trim() || n

/**
 * Los servicios que se ofrecen para una tarea, de a `max`:
 * - correo: los de mandar correos del catálogo, Resend primero (la app ya lo usa: RESEND_API_KEY);
 * - pagos: Mercado Pago primero (la app ya sabe cobrar con él: MP_ACCESS_TOKEN), después los del país de la persona y
 *   los de todo el mundo, como la Tienda;
 * - cobrar (una idea opcional): los del país de la persona primero, después los de todo el mundo;
 * - conexion: esa sola.
 */
export function serviciosPara(s: Servicios, catalogo: ConexionCorta[], pais = '', max = 3): ConexionCorta[] {
  if (s.tipo === 'conexion') return catalogo.filter((c) => c.id === s.id).slice(0, 1)
  const rango = (c: ConexionCorta) => (pais && c.paises.includes(pais) ? 0 : c.paises.includes('global') ? 1 : 2)
  if (s.tipo === 'correo') {
    const de = catalogo.filter((c) => c.categoria === 'mensajes' && /correo|mail/i.test(`${c.id} ${c.nombre}`))
    return de.map((c, i) => [c, c.id === 'correo-resend' ? -1 : i] as const).sort((a, b) => a[1] - b[1]).map(([c]) => c).slice(0, max)
  }
  const pagos = catalogo.map((c, i) => ({ c, i })).filter(({ c }) => c.categoria === 'pagos')
  const orden = pagos.sort((a, b) => (s.tipo === 'pagos' ? Number(b.c.id === 'mercado-pago') - Number(a.c.id === 'mercado-pago') : 0) || rango(a.c) - rango(b.c) || a.i - b.i)
  return orden.map(({ c }) => c).slice(0, max)
}
