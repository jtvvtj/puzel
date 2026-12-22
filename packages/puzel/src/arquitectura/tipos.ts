/**
 * El modelo de «Diseño del sistema» e «Infraestructura» de una app. Contrato con las pantallas:
 * docs/arquitectura/contrato.md (este archivo es su copia en código: si cambias uno, cambia el otro).
 */
export const VERSION_ARQUITECTURA = 1

// ---------- comunes
export type Confianza = 'alta' | 'media' | 'baja'
/** de dónde sale el elemento (ver «Capas de origen») */
export type Origen = 'codigo' | 'config' | 'cuenta' | 'persona' | 'recomendado'
export interface Evidencia {
  archivo: string      // relativo a la carpeta de la app, con «/»
  linea: number        // 1-based; 0 = el archivo entero (p. ej. la ruta del archivo ES la evidencia)
  extracto: string     // ≤ 160 caracteres, una línea, con valores de secretos tapados («•••»)
  origen?: Origen      // si falta, el del elemento; en una fusión cada evidencia guarda el suyo
}
export interface Rastro {
  evidencia: Evidencia[]   // nunca vacío salvo origen 'recomendado' o 'persona'
  confianza: Confianza     // alta: import/llamada/declaración explícita · media: variable de entorno o convención · baja: solo un nombre/hostname
  origen: Origen           // el más fuerte: codigo > config > cuenta > persona > recomendado
  origenes: Origen[]       // todas las capas que lo vieron (fusión)
}

// ---------- componentes
export type Capa = 'cliente' | 'borde' | 'servidor' | 'datos' | 'terceros' | 'observabilidad'
export type TipoComponente =
  // cliente
  | 'navegador' | 'movil' | 'admin'
  // borde
  | 'cdn' | 'middleware' | 'proxy' | 'dns'
  // servidor
  | 'web' | 'api' | 'worker' | 'cron' | 'funcion' | 'tiempo-real'
  // datos
  | 'base' | 'cache' | 'archivos' | 'cola' | 'busqueda'
  // terceros
  | 'pagos' | 'correo' | 'sms' | 'ia' | 'auth' | 'mapas' | 'analitica' | 'tercero' | 'nube'
  // observabilidad
  | 'errores' | 'logs' | 'metricas'
export type Estado = 'funciona' | 'prueba' | 'falta' | 'desconocido'
export interface Proveedor {
  id: string                 // 'stripe', 'aws', 'supabase', 'vercel', 'resend'… (minúsculas, igual que data/infra/logos y data/conexiones)
  nombre: string             // «Stripe», «Amazon S3»
  servicio?: string          // para nubes: «Amazon S3», «Vercel Functions»
  logo?: { claro: string; oscuro: string } | null  // nombres de archivo en data/infra/logos (claro = para fondo claro). null = sin permiso → ícono neutro
  conexion?: string          // id en data/conexiones (para IconoConexion + GET /conexiones)
  aws?: { servicio: string; archivo: string }      // ícono oficial AWS (mapa-infra.ts AWS[]), solo si es ESE servicio
}
export interface Ruta {
  metodo: string             // GET POST … | 'ANY' | 'ACTION' (server action) | 'PAGE' (página SSR) | 'WS'
  ruta: string               // '/api/pedidos/:id'
  recurso: string            // agrupación por recurso: 'pedidos'
  archivo: string; linea: number
  handler?: string           // nombre de la función si se conoce
  protegida?: boolean        // pasa por auth (middleware/guard visible en el código); undefined = no se sabe
}
export interface Tabla {
  nombre: string
  campos: string[]           // los primeros ≤ 30
  relaciones: { a: string; tipo: '1-1' | '1-n' | 'n-1' | 'n-n'; campo?: string }[]
  indices: string[]          // campos con índice/unique declarados (además de la PK)
  evidencia: Evidencia
}
export interface Componente extends Rastro {
  id: string                 // estable entre corridas: 'cliente:navegador', 'servidor:api', 'datos:postgres', 'terceros:stripe', 'aws:s3:fotos-bucket'
  capa: Capa
  tipo: TipoComponente
  nombre: string             // corto, para la caja
  tecnologia?: string        // 'Next.js 14 · app router', 'Express', 'Prisma → Postgres', 'BullMQ'
  proveedor?: Proveedor
  estado: Estado             // funciona (clave presente o no necesita) · prueba (modo de prueba de Puzel) · falta (falta clave) · desconocido
  padre?: string             // componente contenedor (p. ej. un worker dentro de un servicio de compose)
  detalle?: {
    rutas?: Ruta[]           // ≤ 200
    tablas?: Tabla[]         // ≤ 60
    colas?: string[]; tareas?: { nombre: string; cada?: string }[]  // cron: '*/5 * * * *' o '5 min'
    recursos?: string[]      // nombres de bucket/cola/tabla/función que da el código o la cuenta (nunca ARNs con cuenta completa: se tapan)
    puertos?: number[]; imagen?: string; region?: string
  }
  secretos?: string[]        // nombres de variables que usa (nunca valores)
  cuenta?: { proveedor: ProveedorCuenta; fecha: string; region?: string; recurso?: string }  // si origen incluye 'cuenta'
}

// ---------- interacciones
export type Protocolo = 'https' | 'rest' | 'graphql' | 'trpc' | 'rsc' | 'websocket' | 'sse' | 'sql' | 'redis' | 'sdk' | 'webhook' | 'cola' | 'smtp' | 'archivo' | 'interno'
export interface Interaccion extends Rastro {
  id: string                 // `${de}->${a}:${protocolo}`
  de: string; a: string      // ids de componentes
  protocolo: Protocolo
  modo: 'sincrona' | 'asincrona'
  acceso: 'lectura' | 'escritura' | 'ambas'
  estado: Estado
  nota?: string              // 'POST /v1/checkout/sessions', 'SELECT/INSERT en pedidos'
}

// ---------- flujos (secuencias trazadas en el código)
export type TipoFlujo = 'pagina' | 'cuenta' | 'guardar' | 'pagar' | 'webhook' | 'tarea' | 'tiempo-real' | 'archivo' | 'ia' | 'otro'
export interface Paso { n: number; de: string; a: string; accion: string; protocolo: Protocolo; evidencia: Evidencia }
export interface Flujo {
  id: string; tipo: TipoFlujo
  nombre: string             // traducido: «Pagar», «Webhook de pago», «Guardar pedidos»
  disparador: string         // 'POST /api/checkout' · 'cron */5 * * * *' · 'webhook stripe'
  pasos: Paso[]              // 2–10
  confianza: Confianza
}

// ---------- análisis senior
export type TipoNota = 'confianza' | 'secreto' | 'falla-unica' | 'idempotencia' | 'indice' | 'cola' | 'cache' | 'escala' | 'seguridad' | 'desconocido' | 'consola'
export interface Nota {
  id: string; tipo: TipoNota
  nivel: 'info' | 'aviso' | 'riesgo'
  titulo: string; detalle: string     // traducidos (t()), técnicos pero claros
  componentes: string[]
  evidencia: Evidencia[]
  origen: 'codigo' | 'config' | 'recomendado'
}
export interface LimiteConfianza { id: 'cliente' | 'servidor' | 'datos' | 'terceros' | 'nube'; nombre: string; componentes: string[] }
export interface Secreto { nombre: string; publico: boolean /* NEXT_PUBLIC_/VITE_/PUBLIC_ → llega al navegador */; enEjemplo: boolean; componentes: string[]; evidencia: Evidencia[] }

// ---------- despliegue y costos
export interface Costo { mes: number | null; estimado: boolean; fuente?: string; nota?: string }  // US$ al mes; null = desconocido (p. ej. un servicio que solo está en la consola)
export interface Unidad {
  componente: string         // id de componente
  proveedor: string          // 'vercel', 'render', 'supabase', 'aws', 'computador'
  servicio: string           // 'Web Service', 'Postgres', 'Lambda'
  region?: string; plan?: string
  regionPorDefecto?: boolean   // la región no está declarada: es la que usa el proveedor por defecto (p. ej. Vercel iad1)
  incluidoEn?: string          // va dentro de la unidad de otro componente (middleware dentro de la web): mismo despliegue, sin costo aparte
  costo: Costo
  origen: Origen; evidencia: Evidencia[]
}
export interface Escenario { id: 'ahora' | 'publicar' | 'crecer'; nombre: string; personas: number | null; total: Costo; unidades: { componente: string; costo: Costo; plan?: string }[]; supuestos: string[] }
export interface Despliegue {
  origen: 'config' | 'recomendado'      // 'config' si el repo declara cómo se publica
  declarado: { tipo: 'docker' | 'compose' | 'vercel' | 'netlify' | 'fly' | 'railway' | 'render' | 'cloudflare' | 'procfile' | 'github-actions' | 'terraform' | 'cdk' | 'serverless' | 'amplify' | 'k8s'; archivo: string; resumen: string; evidencia: Evidencia[] }[]
  unidades: Unidad[]
  escenarios: Escenario[]               // siempre 3: ahora / al publicar / con N personas (crecer)
  receta?: { id: string; nombre: string }  // receta de data/infra/recetas.yml usada si origen 'recomendado'
}

// ---------- capas de origen
export type ProveedorCuenta = 'aws' | 'vercel' | 'railway' | 'render' | 'supabase' | 'firebase' | 'cloudflare' | 'netlify'
export interface EstadoFuente {
  proveedor: ProveedorCuenta; nombre: string
  estado: 'sin-conectar' | 'conectada' | 'leida' | 'error' | 'sin-adaptador'
  fecha?: string; recursos?: number; error?: string
  señales: Evidencia[]       // por qué se sugiere esta cuenta (SDK, hostname, env…)
}
export interface ElementoPersona {   // «algo que configuré en la consola»
  id?: string
  nombre: string; tipo: TipoComponente; proveedor?: string; servicio?: string
  conectaCon?: string[]      // ids de componentes
  region?: string; costoMes?: number; nota?: string
}

// ---------- raíz
export interface Arquitectura {
  version: 1
  app: { id: string; nombre: string; abierta: boolean }
  huella: string; generado: string      // huella de archivos (sha1 corto) y fecha ISO
  stack: { lenguajes: string[]; frameworks: { nombre: string; forma: string; evidencia: Evidencia[] }[]; monorepo: boolean }
  componentes: Componente[]
  interacciones: Interaccion[]
  flujos: Flujo[]
  limites: LimiteConfianza[]
  secretos: Secreto[]
  notas: Nota[]
  despliegue: Despliegue
  fuentes: EstadoFuente[]
  noSupe: string[]                      // lo que no se pudo leer (traducido)
  cortado: boolean                      // se llegó al tope de archivos/bytes
}
