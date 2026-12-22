/**
 * El modelo de arquitectura de una app, tal como lo manda el motor (GET /apps/:id/arquitectura).
 * Copia de los tipos de docs/arquitectura/contrato.md (packages/puzel/src/arquitectura/tipos.ts): el Studio no depende del
 * paquete del motor. Si el contrato cambia, se cambia aquí también.
 */
export type Confianza = 'alta' | 'media' | 'baja'
export type Origen = 'codigo' | 'config' | 'cuenta' | 'persona' | 'recomendado'
export interface Evidencia { archivo: string; linea: number; extracto: string; origen?: Origen }
export interface Rastro { evidencia: Evidencia[]; confianza: Confianza; origen: Origen; origenes: Origen[] }

export type Capa = 'cliente' | 'borde' | 'servidor' | 'datos' | 'terceros' | 'observabilidad'
export type TipoComponente =
  | 'navegador' | 'movil' | 'admin'
  | 'cdn' | 'middleware' | 'proxy' | 'dns'
  | 'web' | 'api' | 'worker' | 'cron' | 'funcion' | 'tiempo-real'
  | 'base' | 'cache' | 'archivos' | 'cola' | 'busqueda'
  | 'pagos' | 'correo' | 'sms' | 'ia' | 'auth' | 'mapas' | 'analitica' | 'tercero' | 'nube'
  | 'errores' | 'logs' | 'metricas'
export type Estado = 'funciona' | 'prueba' | 'falta' | 'desconocido'
export interface Proveedor {
  id: string
  nombre: string
  servicio?: string
  logo?: { claro: string; oscuro: string } | null
  conexion?: string
  aws?: { servicio: string; archivo: string }
}
export interface Ruta { metodo: string; ruta: string; recurso: string; archivo: string; linea: number; handler?: string; protegida?: boolean }
export interface Tabla { nombre: string; campos: string[]; relaciones: { a: string; tipo: '1-1' | '1-n' | 'n-1' | 'n-n'; campo?: string }[]; indices: string[]; evidencia: Evidencia }
export interface Componente extends Rastro {
  id: string
  capa: Capa
  tipo: TipoComponente
  nombre: string
  tecnologia?: string
  proveedor?: Proveedor
  estado: Estado
  padre?: string
  detalle?: {
    rutas?: Ruta[]
    tablas?: Tabla[]
    colas?: string[]
    tareas?: { nombre: string; cada?: string }[]
    recursos?: string[]
    puertos?: number[]
    imagen?: string
    region?: string
  }
  secretos?: string[]
  cuenta?: { proveedor: ProveedorCuenta; fecha: string; region?: string; recurso?: string }
}
export type Protocolo = 'https' | 'rest' | 'graphql' | 'trpc' | 'rsc' | 'websocket' | 'sse' | 'sql' | 'redis' | 'sdk' | 'webhook' | 'cola' | 'smtp' | 'archivo' | 'interno'
export interface Interaccion extends Rastro {
  id: string
  de: string
  a: string
  protocolo: Protocolo
  modo: 'sincrona' | 'asincrona'
  acceso: 'lectura' | 'escritura' | 'ambas'
  estado: Estado
  nota?: string
}
export type TipoFlujo = 'pagina' | 'cuenta' | 'guardar' | 'pagar' | 'webhook' | 'tarea' | 'tiempo-real' | 'archivo' | 'ia' | 'otro'
export interface Paso { n: number; de: string; a: string; accion: string; protocolo: Protocolo; evidencia: Evidencia }
export interface Flujo { id: string; tipo: TipoFlujo; nombre: string; disparador: string; pasos: Paso[]; confianza: Confianza }
export type TipoNota = 'confianza' | 'secreto' | 'falla-unica' | 'idempotencia' | 'indice' | 'cola' | 'cache' | 'escala' | 'seguridad' | 'desconocido' | 'consola'
export interface Nota {
  id: string
  tipo: TipoNota
  nivel: 'info' | 'aviso' | 'riesgo'
  titulo: string
  detalle: string
  componentes: string[]
  evidencia: Evidencia[]
  origen: 'codigo' | 'config' | 'recomendado'
}
export interface LimiteConfianza { id: 'cliente' | 'servidor' | 'datos' | 'terceros' | 'nube'; nombre: string; componentes: string[] }
export interface Secreto { nombre: string; publico: boolean; enEjemplo: boolean; componentes: string[]; evidencia: Evidencia[] }
export interface Costo { mes: number; estimado: boolean; fuente?: string; nota?: string }
export interface Unidad { componente: string; proveedor: string; servicio: string; region?: string; plan?: string; costo: Costo; origen: Origen; evidencia: Evidencia[] }
export interface Escenario { id: 'ahora' | 'publicar' | 'crecer'; nombre: string; personas: number | null; total: Costo; unidades: { componente: string; costo: Costo; plan?: string }[]; supuestos: string[] }
export interface Despliegue {
  origen: 'config' | 'recomendado'
  declarado: { tipo: string; archivo: string; resumen: string; evidencia: Evidencia[] }[]
  unidades: Unidad[]
  escenarios: Escenario[]
  receta?: { id: string; nombre: string }
}
export type ProveedorCuenta = 'aws' | 'vercel' | 'railway' | 'render' | 'supabase' | 'firebase' | 'cloudflare' | 'netlify'
export interface EstadoFuente {
  proveedor: ProveedorCuenta
  nombre: string
  estado: 'sin-conectar' | 'conectada' | 'leida' | 'error' | 'sin-adaptador'
  fecha?: string
  recursos?: number
  error?: string
  señales: Evidencia[]
}
export interface ElementoPersona {
  id?: string
  nombre: string
  tipo: TipoComponente
  proveedor?: string
  servicio?: string
  conectaCon?: string[]
  region?: string
  costoMes?: number
  nota?: string
}
export interface Arquitectura {
  version: 1
  app: { id: string; nombre: string; abierta: boolean }
  huella: string
  generado: string
  stack: { lenguajes: string[]; frameworks: { nombre: string; forma: string; evidencia: Evidencia[] }[]; monorepo: boolean }
  componentes: Componente[]
  interacciones: Interaccion[]
  flujos: Flujo[]
  limites: LimiteConfianza[]
  secretos: Secreto[]
  notas: Nota[]
  despliegue: Despliegue
  fuentes: EstadoFuente[]
  noSupe: string[]
  cortado: boolean
}

/** Las franjas del diagrama, de izquierda a derecha. Los workers y cron van en «En segundo plano». */
export type Franja = 'clientes' | 'borde' | 'servidor' | 'fondo' | 'datos' | 'terceros'
export const FRANJAS: Franja[] = ['clientes', 'borde', 'servidor', 'fondo', 'datos', 'terceros']
export function franjaDe(c: Pick<Componente, 'capa' | 'tipo'>): Franja {
  if (c.capa === 'cliente') return 'clientes'
  if (c.capa === 'borde') return 'borde'
  if (c.capa === 'servidor') return c.tipo === 'worker' || c.tipo === 'cron' ? 'fondo' : 'servidor'
  if (c.capa === 'datos') return 'datos'
  return 'terceros'
}

/** Orden de importancia dentro de una franja (lo más central arriba). */
const PESO_TIPO: Record<TipoComponente, number> = {
  navegador: 0, movil: 1, admin: 2,
  dns: 0, cdn: 1, proxy: 2, middleware: 3,
  web: 0, api: 1, 'tiempo-real': 2, funcion: 3, worker: 0, cron: 1,
  base: 0, cache: 1, cola: 2, archivos: 3, busqueda: 4,
  auth: 0, pagos: 1, correo: 2, sms: 3, ia: 4, mapas: 5, analitica: 6, nube: 7, tercero: 8, errores: 9, logs: 10, metricas: 11,
}
export const pesoTipo = (t: TipoComponente) => PESO_TIPO[t] ?? 50

/** La línea de detalle real de una tarjeta, armada solo con lo que trae el modelo. */
export function lineaDetalle(c: Componente, t: (k: string, v?: Record<string, string | number>) => string): string {
  const partes: string[] = []
  const prov = c.proveedor?.servicio ?? c.proveedor?.nombre
  const rutas = c.detalle?.rutas?.length ?? 0
  const tablas = c.detalle?.tablas?.length ?? 0
  const tareas = c.detalle?.tareas?.length ?? 0
  const colas = c.detalle?.colas?.length ?? 0
  if (rutas) {
    const pre = prefijoComun(c.detalle!.rutas!.map((r) => r.ruta))
    if (pre) partes.push(pre)
    partes.push(t('sistema.detalle.rutas', { n: rutas }))
  } else if (tablas) {
    if (prov) partes.push(prov)
    partes.push(t('sistema.detalle.tablas', { n: tablas }))
  } else if (tareas) {
    const una = c.detalle!.tareas![0]!
    partes.push(tareas === 1 && una.cada ? una.cada : t('sistema.detalle.tareas', { n: tareas }))
  } else if (colas) {
    if (prov) partes.push(prov)
    partes.push(t('sistema.detalle.colas', { n: colas }))
  } else {
    if (prov && prov !== c.nombre) partes.push(prov)
    if (c.tecnologia) partes.push(c.tecnologia)
  }
  return partes.join(' · ')
}
/** «/api/pedidos», «/api/clientes» → «/api». */
export function prefijoComun(rutas: string[]): string {
  if (!rutas.length) return ''
  const partes = rutas.map((r) => r.split('/').filter(Boolean))
  const out: string[] = []
  for (let i = 0; ; i++) {
    const x = partes[0]![i]
    if (!x || x.startsWith(':') || x.startsWith('[') || !partes.every((p) => p[i] === x)) break
    out.push(x)
  }
  return out.length ? `/${out.join('/')}` : ''
}

/** Etiqueta corta del protocolo para la flecha. */
export const ETIQUETA_PROTOCOLO: Record<Protocolo, string> = {
  https: 'HTTPS', rest: 'REST', graphql: 'GraphQL', trpc: 'tRPC', rsc: 'RSC', websocket: 'WebSocket', sse: 'SSE', sql: 'SQL',
  redis: 'Redis', sdk: 'SDK', webhook: 'webhook', cola: 'cola', smtp: 'SMTP', archivo: 'archivo', interno: 'interno',
}
