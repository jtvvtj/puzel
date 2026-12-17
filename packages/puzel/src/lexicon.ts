/**
 * Léxico de Puzel: cómo se dicen las piezas (español e inglés) y de qué piezas está hecho cada tipo de pantalla.
 * Es lo que permite «ver la app como un puzzle» sin gastar tokens del modelo: la descomposición es determinista.
 */

/** término del usuario → términos con los que buscar en la biblioteca */
export const SYNONYMS: Record<string, string[]> = {
  boton: ['button'],
  botones: ['button'],
  precios: ['pricing', 'plan'],
  precio: ['pricing'],
  planes: ['pricing', 'plan'],
  testimonios: ['testimonial', 'review'],
  testimonio: ['testimonial'],
  resenas: ['testimonial', 'review'],
  opiniones: ['testimonial', 'review'],
  grafico: ['chart'],
  graficos: ['chart'],
  grafica: ['chart'],
  estadisticas: ['stats', 'chart', 'kpi'],
  metricas: ['stats', 'kpi', 'chart'],
  tabla: ['table', 'data table'],
  tablas: ['table'],
  formulario: ['form', 'input'],
  formularios: ['form'],
  login: ['login', 'sign in', 'auth'],
  ingreso: ['login', 'sign in'],
  sesion: ['login', 'sign in', 'auth'],
  registro: ['sign up', 'register', 'auth'],
  contrasena: ['password'],
  carrusel: ['carousel', 'slider'],
  pie: ['footer'],
  piedepagina: ['footer'],
  barra: ['navbar', 'sidebar'],
  lateral: ['sidebar'],
  navegacion: ['navbar', 'navigation', 'menu'],
  menu: ['menu', 'dropdown'],
  modal: ['dialog', 'modal'],
  dialogo: ['dialog', 'modal'],
  pestanas: ['tabs'],
  notificacion: ['toast', 'notification', 'sonner'],
  notificaciones: ['toast', 'notification'],
  aviso: ['alert', 'toast'],
  alerta: ['alert'],
  calendario: ['calendar', 'date picker'],
  fecha: ['date picker', 'calendar'],
  subir: ['upload', 'file upload', 'dropzone'],
  archivo: ['file', 'upload'],
  archivos: ['file', 'upload'],
  buscador: ['search', 'command'],
  busqueda: ['search', 'command'],
  preguntas: ['faq', 'accordion'],
  frecuentes: ['faq'],
  equipo: ['team'],
  contacto: ['contact', 'form'],
  portada: ['hero'],
  cabecera: ['hero', 'header', 'navbar'],
  caracteristicas: ['feature', 'features'],
  funciones: ['feature', 'features'],
  beneficios: ['feature', 'benefits'],
  llamada: ['cta'],
  perfil: ['profile', 'avatar'],
  usuario: ['user', 'avatar', 'profile'],
  carrito: ['cart', 'shopping cart'],
  producto: ['product', 'card'],
  productos: ['product', 'grid'],
  tienda: ['ecommerce', 'product', 'shop'],
  pago: ['checkout', 'payment'],
  cargando: ['loader', 'spinner', 'skeleton'],
  progreso: ['progress'],
  interruptor: ['switch', 'toggle'],
  casilla: ['checkbox'],
  deslizador: ['slider', 'range'],
  etiqueta: ['badge', 'tag'],
  insignia: ['badge'],
  avatar: ['avatar'],
  fondo: ['background'],
  animado: ['animated'],
  animacion: ['animated', 'motion'],
  texto: ['text'],
  chat: ['chat', 'message'],
  mensajes: ['chat', 'message'],
  mapa: ['map'],
  linea: ['timeline'],
  tiempo: ['timeline'],
  pasos: ['stepper', 'steps'],
  ajustes: ['settings'],
  configuracion: ['settings'],
  kanban: ['kanban', 'board'],
  galeria: ['gallery', 'image'],
  video: ['video', 'player'],
  reproductor: ['player', 'audio', 'video'],
  migas: ['breadcrumb'],
  paginacion: ['pagination'],
  acordeon: ['accordion'],
  tooltip: ['tooltip'],
  arrastrar: ['drag', 'sortable', 'dnd'],
  paleta: ['command palette'],
  comandos: ['command'],
  selector: ['picker', 'select'],
  // dominios de app (sobre todo para `base`: el catálogo de apps está descrito en inglés, y «guardar enlaces» no
  // encontraba los gestores de marcadores)
  enlace: ['link', 'bookmark'],
  marcador: ['bookmark'],
  favoritos: ['bookmark', 'favorites'],
  buscar: ['search'],
  notas: ['notes', 'note taking'],
  tareas: ['todo', 'task'],
  pendientes: ['todo', 'task'],
  gastos: ['expense', 'budget', 'finance'],
  presupuesto: ['budget', 'finance'],
  finanzas: ['finance', 'budget'],
  recetas: ['recipe', 'cooking'],
  reservas: ['booking', 'reservation'],
  citas: ['appointment', 'booking', 'scheduling'],
  facturas: ['invoice', 'billing'],
  factura: ['invoice', 'billing'],
  inventario: ['inventory', 'stock'],
  habitos: ['habit', 'tracker'],
  encuestas: ['survey', 'poll'],
  clientes: ['customer', 'crm'],
  pedidos: ['orders'],
  empleados: ['employee', 'hr'],
  foro: ['forum', 'community'],
  wiki: ['wiki', 'knowledge base'],
}

export type Slot = {
  /** identificador estable de la ranura */
  id: string
  /** qué hace, en español */
  label: string
  /** búsqueda en la biblioteca */
  query: string
  /** categorías del registry que la cubren (filtra resultados) */
  categories?: string[]
  /** aquí va contenido propio (artículos, productos, filas): mejor una pieza que lo reciba que una de contenido fijo */
  content?: boolean
  /** campos que una pieza de esta ranura puede recibir (ver FIELDS): con ellos se mide si calza con lo que pide el texto */
  fields?: Field[]
  /** cómo se la nombra en un pedido (minúsculas, sin acentos): dentro de un plano, solo entran las nombradas y las `core` */
  words?: string[]
  /** imprescindible en su plano: entra aunque el pedido no la nombre («una landing» trae barra, portada y pie) */
  core?: boolean
}

/** Campos de contenido que un pedido puede exigir de una pieza («tarjetas con imagen, autor y fecha»). */
export type Field = 'title' | 'description' | 'image' | 'author' | 'date' | 'tags' | 'href' | 'price' | 'readTime' | 'quote' | 'body' | 'buttonText' | 'role' | 'avatar' | 'rating'

export const FIELD_LABEL: Record<Field, string> = {
  title: 'título', description: 'extracto', image: 'imagen', author: 'autor', date: 'fecha', tags: 'etiquetas', href: 'enlace',
  price: 'precio', readTime: 'tiempo de lectura', quote: 'cita', body: 'cuerpo', buttonText: 'botón', role: 'cargo', avatar: 'avatar', rating: 'valoración',
}

/** Cómo se nombra cada campo en el pedido (minúsculas sin acentos, palabras completas). */
export const FIELD_WORDS: Record<Field, string[]> = {
  title: ['titulo', 'titulos', 'title', 'titular'],
  description: ['extracto', 'extractos', 'resumen', 'descripcion', 'excerpt', 'bajada', 'description'],
  image: ['imagen', 'imagenes', 'foto', 'fotos', 'portada de articulo', 'image', 'images', 'miniatura', 'thumbnail'],
  author: ['autor', 'autores', 'autora', 'author', 'firma'],
  date: ['fecha', 'fechas', 'date', 'publicado el'],
  tags: ['etiqueta', 'etiquetas', 'tags', 'tag', 'categoria', 'categorias'],
  href: ['enlace', 'enlaces', 'link', 'links'],
  price: ['precio', 'precios', 'price', 'monto'],
  readTime: ['tiempo de lectura', 'minutos de lectura', 'read time', 'reading time'],
  quote: ['cita', 'citas', 'quote', 'blockquote'],
  body: ['subtitulos', 'subtitulo', 'parrafos', 'cuerpo', 'contenido completo', 'articulo completo'],
  buttonText: ['boton', 'botones', 'button'],
  role: ['cargo', 'rol', 'puesto', 'role'],
  avatar: ['avatar', 'avatares'],
  rating: ['valoracion', 'estrellas', 'rating', 'calificacion'],
}

/** Qué nombres de prop cubren cada campo (`coverImage` → imagen, `children:slot` → cuerpo). */
export const PROP_FIELDS: Record<Field, RegExp> = {
  title: /^(title|heading|headline|name)$/i,
  description: /^(description|excerpt|summary|subtitle|subheading|text|intro|caption|bio)$/i,
  image: /(image|img|src|cover|photo|thumbnail|picture)/i,
  author: /(author|writer|byline)/i,
  date: /(date|published|timeago)|^time$/i,
  tags: /(tags?|categor|label|badge|eyebrow)/i,
  href: /(href|link|url)$/i,
  price: /(price|amount|cost)/i,
  readTime: /(read.?time|reading)/i,
  quote: /(quote|testimonial)/i,
  body: /^(children|content|body|markdown|html)$/i,
  buttonText: /(button|cta|action)(text|label)?$/i,
  role: /^(role|position|job|jobtitle|occupation)$/i,
  avatar: /avatar/i,
  rating: /(rating|stars)/i,
}

/**
 * El mismo nombre significa otra cosa según la ranura: en un testimonio `text` es la cita y `name` el autor; en un
 * equipo `name` es la persona (su «título») y `photo` su imagen; en precios `plan` es el título.
 */
export const SLOT_PROP_FIELDS: Record<string, Partial<Record<Field, RegExp>>> = {
  testimonials: {
    quote: /^(text|content|description|body|review|message|comment)$/i,
    author: /^(name|fullname|author|user|username)$/i,
    role: /^(title|company|position|job|jobtitle|handle)$/i,
    avatar: /^(image|img|photo|src|picture|avatarurl)$/i,
  },
  team: {
    title: /^(name|fullname)$/i,
    role: /^(title|position|job|jobtitle)$/i,
    avatar: /^(image|img|photo|src|picture)$/i,
  },
  pricing: { title: /^(name|plan|tier|label)$/i, description: /^(features|about)$/i },
  'product-grid': { title: /^(name|product)$/i },
  'product-detail': { title: /^(name|product)$/i },
  profile: { title: /^(name|fullname|username)$/i, description: /^(bio|about)$/i },
}

const SLOT_FIELDS: Record<string, Field[]> = {
  'post-list': ['title', 'description', 'image', 'author', 'date', 'tags', 'href', 'readTime'],
  article: ['title', 'body', 'author', 'date', 'readTime', 'quote', 'image', 'tags'],
  'product-grid': ['title', 'description', 'image', 'price', 'rating', 'href'],
  'product-detail': ['title', 'description', 'image', 'price', 'rating', 'buttonText'],
  newsletter: ['title', 'description', 'buttonText'],
  team: ['title', 'image', 'role', 'avatar'],
  testimonials: ['quote', 'author', 'role', 'avatar', 'rating'],
  pricing: ['title', 'price', 'description', 'buttonText'],
  profile: ['title', 'description', 'avatar', 'role'],
  hero: ['title', 'description', 'image', 'buttonText'],
  cta: ['title', 'description', 'buttonText'],
}

/** Cómo se nombra cada ranura en un pedido. */
const SLOT_WORDS: Record<string, string[]> = {
  navbar: ['barra de navegacion', 'navegacion', 'navbar', 'menu de navegacion', 'menu principal', 'header', 'encabezado', 'cabecera'],
  hero: ['hero', 'portada', 'banner principal', 'seccion principal'],
  features: ['caracteristicas', 'features', 'beneficios', 'funcionalidades', 'ventajas'],
  logos: ['logos', 'marcas', 'clientes que confian', 'logo cloud'],
  testimonials: ['testimonios', 'testimonials', 'resenas', 'opiniones'],
  pricing: ['precios', 'pricing', 'planes', 'tarifas'],
  faq: ['preguntas frecuentes', 'faq'],
  cta: ['llamado a la accion', 'llamada a la accion', 'call to action', 'cta'],
  footer: ['pie de pagina', 'footer'],
  sidebar: ['barra lateral', 'sidebar', 'menu lateral'],
  kpis: ['tarjetas de metricas', 'metricas', 'kpi', 'kpis', 'indicadores', 'estadisticas'],
  chart: ['grafico', 'graficos', 'chart', 'charts'],
  table: ['tabla', 'tablas', 'table'],
  activity: ['actividad', 'actividad reciente', 'feed'],
  'user-menu': ['menu de usuario', 'menu del usuario', 'avatar'],
  login: ['login', 'inicio de sesion', 'iniciar sesion', 'sign in', 'ingresar'],
  signup: ['registro', 'sign up', 'crear cuenta', 'registrarse'],
  'product-grid': ['productos', 'grilla de productos', 'catalogo', 'listado de productos'],
  'product-detail': ['detalle de producto', 'ficha de producto', 'pagina de producto', 'detalle'],
  cart: ['carrito', 'cart'],
  checkout: ['checkout', 'pago', 'pagar'],
  'post-list': ['articulos', 'posts', 'entradas', 'lista de articulos', 'noticias'],
  article: ['articulo', 'post', 'entrada'],
  newsletter: ['newsletter', 'suscripcion', 'suscribirse', 'boletin'],
  profile: ['perfil', 'profile'],
  'settings-form': ['ajustes', 'configuracion', 'settings', 'preferencias'],
  'mobile-screen': ['pantalla', 'pantallas'],
  'tab-bar': ['pestanas', 'tab bar', 'tabs', 'barra inferior'],
}
/**
 * Ranuras imprescindibles de su plano. Sin barra lateral, métricas ni «pantalla móvil»: en el benchmark se proponían
 * sin que el pedido las nombrara (admin de usuarios, gráficos en una app con barra superior, una app de hábitos) y los
 * agentes las descartaban siempre. Si el pedido las nombra, entran igual.
 */
const CORE_SLOTS = new Set(['navbar', 'hero', 'footer', 'login', 'signup', 'product-grid', 'product-detail', 'cart', 'post-list', 'article', 'profile', 'settings-form', 'tab-bar'])

/**
 * Ranuras de contenido propio: una pieza con el contenido escrito adentro obliga a reescribirla. Login y registro
 * también: sus campos, enlaces y botones cambian en cada app (un login de contenido fijo se descartaba).
 */
const CONTENT_SLOTS = new Set(['post-list', 'article', 'product-grid', 'product-detail', 'cart', 'table', 'chart', 'kpis', 'activity', 'profile', 'login', 'signup'])
const S = (id: string, label: string, query: string, categories?: string[]): Slot => ({
  id,
  label,
  query,
  categories,
  ...(CONTENT_SLOTS.has(id) ? { content: true } : {}),
  ...(SLOT_FIELDS[id] ? { fields: SLOT_FIELDS[id] } : {}),
  ...(SLOT_WORDS[id] ? { words: SLOT_WORDS[id] } : {}),
  ...(CORE_SLOTS.has(id) ? { core: true } : {}),
})

/** Tipos de pantalla/app → piezas. Claves en minúsculas sin acentos; se detectan por palabras del pedido. */
export const BLUEPRINTS: { id: string; label: string; triggers: string[]; slots: Slot[] }[] = [
  {
    id: 'landing',
    label: 'Landing page',
    triggers: ['landing', 'pagina de inicio', 'home page', 'homepage', 'sitio web', 'web de', 'marketing', 'saas', 'startup', 'producto digital'],
    slots: [
      S('navbar', 'Barra de navegación', 'navbar header navigation', ['navigation']),
      S('hero', 'Portada (hero)', 'hero', ['hero']),
      S('features', 'Características', 'features', ['feature']),
      S('logos', 'Logos de clientes', 'logo cloud marquee logos'),
      S('testimonials', 'Testimonios', 'testimonials', ['testimonial']),
      S('pricing', 'Precios', 'pricing', ['pricing']),
      S('faq', 'Preguntas frecuentes', 'faq accordion', ['faq']),
      S('cta', 'Llamado a la acción', 'cta call to action', ['cta']),
      S('footer', 'Pie de página', 'footer', ['footer']),
    ],
  },
  {
    id: 'dashboard',
    label: 'Dashboard / panel',
    triggers: ['dashboard', 'panel', 'admin', 'backoffice', 'back office', 'analitica', 'analytics', 'metricas', 'kpi'],
    slots: [
      S('sidebar', 'Barra lateral', 'sidebar navigation', ['navigation', 'dashboard']),
      S('kpis', 'Tarjetas de métricas', 'stats kpi card metric', ['dashboard', 'card']),
      S('chart', 'Gráfico', 'chart area bar line', ['chart']),
      S('table', 'Tabla de datos', 'data table', ['table']),
      S('activity', 'Actividad reciente', 'activity feed timeline recent', ['list', 'dashboard']),
      S('user-menu', 'Menú de usuario', 'user dropdown avatar menu', ['menu', 'avatar']),
    ],
  },
  {
    id: 'auth',
    label: 'Autenticación',
    triggers: ['login', 'inicio de sesion', 'iniciar sesion', 'registro', 'sign in', 'sign up', 'autenticacion', 'auth', 'cuenta'],
    slots: [S('login', 'Inicio de sesión', 'login sign in form', ['auth', 'form']), S('signup', 'Registro', 'sign up register form', ['auth', 'form'])],
  },
  {
    id: 'ecommerce',
    label: 'Tienda',
    triggers: ['tienda', 'ecommerce', 'e-commerce', 'carrito', 'checkout', 'productos', 'catalogo de productos', 'shop'],
    slots: [
      S('product-grid', 'Grilla de productos', 'product card grid', ['card', 'ecommerce']),
      S('product-detail', 'Detalle de producto', 'product detail gallery'),
      S('cart', 'Carrito', 'cart shopping', ['ecommerce']),
      S('checkout', 'Checkout', 'checkout payment form', ['form']),
    ],
  },
  {
    id: 'blog',
    label: 'Blog / contenido',
    // sin «contenido»: «contenido de ejemplo realista» (en casi todo pedido) colaba un blog en admin, tienda y saas
    triggers: ['blog', 'articulos', 'noticias', 'revista', 'docs', 'documentacion'],
    slots: [S('post-list', 'Lista de artículos', 'blog post card list'), S('article', 'Artículo', 'article typography prose blog'), S('newsletter', 'Suscripción', 'newsletter subscribe email')],
  },
  {
    id: 'settings',
    label: 'Ajustes / perfil',
    triggers: ['ajustes', 'configuracion', 'settings', 'perfil', 'profile', 'cuenta de usuario'],
    slots: [S('profile', 'Perfil', 'profile card avatar'), S('settings-form', 'Formulario de ajustes', 'settings form switch', ['form', 'toggle'])],
  },
  {
    id: 'mobile',
    label: 'App móvil',
    triggers: ['app movil', 'aplicacion movil', 'mobile app', 'expo', 'react native', 'ios', 'android', 'telefono', 'celular'],
    slots: [S('mobile-screen', 'Pantalla móvil', 'screen', ['mobile-screen']), S('tab-bar', 'Barra de pestañas', 'tab bar bottom navigation', ['navigation', 'tabs'])],
  },
]

/** Piezas sueltas mencionadas en el pedido (además de los planos): «con un kanban», «un calendario»… */
export const LOOSE_SLOTS: { triggers: string[]; slot: Slot }[] = [
  { triggers: ['kanban'], slot: S('kanban', 'Tablero kanban', 'kanban board sortable') },
  { triggers: ['selector de fechas', 'selector de fecha', 'rango de fechas', 'rango de fecha', 'date picker', 'datepicker', 'date range'], slot: S('datepicker', 'Selector de fechas', 'date range picker calendar popover', ['input']) },
  { triggers: ['calendario', 'calendar', 'agenda'], slot: S('calendar', 'Calendario', 'calendar date picker', ['input']) },
  // sin «mensajes» suelto: «mensajes de error bajo cada campo» no es un chat
  { triggers: ['chat', 'mensajeria', 'mensajes entre', 'mensajes directos', 'bandeja de mensajes'], slot: S('chat', 'Chat', 'chat message') },
  { triggers: ['paleta de comandos', 'command palette', 'cmd k', 'buscador'], slot: S('command', 'Buscador / paleta de comandos', 'command palette search', ['menu', 'input']) },
  { triggers: ['subir archivos', 'upload', 'dropzone', 'adjuntar'], slot: S('upload', 'Subir archivos', 'file upload dropzone', ['input']) },
  { triggers: ['grafico', 'graficos', 'chart', 'charts'], slot: S('chart', 'Gráfico', 'chart', ['chart']) },
  { triggers: ['tabla', 'table'], slot: S('table', 'Tabla de datos', 'data table', ['table']) },
  { triggers: ['mapa', 'map'], slot: S('map', 'Mapa', 'map') },
  { triggers: ['carrusel', 'carousel', 'slider de imagenes'], slot: S('carousel', 'Carrusel', 'carousel', ['carousel']) },
  { triggers: ['notificaciones', 'toast', 'avisos'], slot: S('toast', 'Notificaciones', 'toast sonner notification', ['feedback']) },
  { triggers: ['linea de tiempo', 'timeline'], slot: S('timeline', 'Línea de tiempo', 'timeline') },
  { triggers: ['pasos', 'stepper', 'wizard'], slot: S('stepper', 'Pasos', 'stepper steps wizard') },
  { triggers: ['precios', 'pricing', 'planes'], slot: S('pricing', 'Precios', 'pricing', ['pricing']) },
  { triggers: ['testimonios', 'testimonials', 'resenas'], slot: S('testimonials', 'Testimonios', 'testimonials', ['testimonial']) },
  { triggers: ['preguntas frecuentes', 'faq'], slot: S('faq', 'Preguntas frecuentes', 'faq accordion', ['faq']) },
  { triggers: ['formulario de contacto', 'contacto'], slot: S('contact', 'Contacto', 'contact form', ['form']) },
  { triggers: ['equipo', 'team'], slot: S('team', 'Equipo', 'team members') },
  { triggers: ['galeria', 'gallery'], slot: S('gallery', 'Galería', 'gallery image grid', ['media']) },
  { triggers: ['video', 'reproductor'], slot: S('video', 'Reproductor de video', 'video player', ['media']) },
  { triggers: ['fondo animado', 'animated background'], slot: S('background', 'Fondo animado', 'animated background', ['background']) },
]

export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Expande una búsqueda con sinónimos (es → en). */
export function expandQuery(q: string): string {
  const words = fold(q).split(/[^a-z0-9]+/).filter(Boolean)
  const out = new Set<string>(words)
  for (const w of words) {
    // plurales simples del español: «fechas» → «fecha», «tablas» → «tabla»
    const forms = [w, w.endsWith('es') ? w.slice(0, -2) : '', w.endsWith('s') ? w.slice(0, -1) : ''].filter(Boolean)
    for (const f of forms) for (const s of SYNONYMS[f] ?? []) out.add(s)
  }
  return [...out].join(' ')
}
