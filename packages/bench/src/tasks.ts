/**
 * Batería de tareas del benchmark. Cada tarea es un pedido fijo (en español, sin mencionar tgh ni Puzel) y pruebas
 * de aceptación automáticas. Las mismas tareas se corren con un agente solo y con Puzel; solo cuentan las corridas
 * que pasan sus pruebas.
 */

/** `nav`: navegación dentro de la app (pushState + popstate), sin recargar: conserva el estado (p. ej. el carrito) */
export type Step = { press: string } | { nav: string } | { click: { role: 'button' | 'link' | 'tab' | 'menuitem'; name: string } } | { fill: { label: string; value: string } } | { wait: number }
export type Expect = { text: string } | { selector: string; min?: number } | { role: string; name?: string; min?: number } | { anyOf: Expect[] }

export type Check =
  | { kind: 'build'; command?: string }
  | { kind: 'page'; name: string; path: string; steps?: Step[]; expect: Expect[] }
  | { kind: 'vitest'; name: string; file: string; content: string }
  | { kind: 'grep'; name: string; glob: string; pattern: string }
  /** cada uno de los `patterns` aparece en algún archivo cuya ruta relativa calza con `path` (regex; incluye carpetas ocultas) */
  | { kind: 'file'; name: string; path: string; patterns: string[] }
  /** el mensaje final del agente contiene todos los `patterns` (regex, sin distinguir mayúsculas) */
  | { kind: 'final'; name: string; patterns: string[] }

export type TaskKind = 'app-completa' | 'nueva-app' | 'funcionalidad' | 'micro' | 'control' | 'herramienta'

export interface Task {
  id: string
  kind: TaskKind
  title: string
  /** carpeta de inicio: vacía o una copia de fixtures/<nombre> */
  fixture: 'empty' | 'vite-app' | 'app-con-huecos' | 'app-con-servicios' | 'tienda-puzel'
  prompt: string
  checks: Check[]
  /** minutos máximos para el agente */
  timeoutMin: number
  /** app completa: tipo cuyas reglas de calidad se comprueban al final (packages/puzel/src/comprobar) */
  reglas?: string
  /** páginas a capturar con la app levantada (nombre, ruta) */
  paginas?: [string, string][]
}

const WEB_NEW = `Crea la app en esta carpeta (está vacía) con Vite + React + TypeScript + Tailwind CSS v4, usando npm. Usa React Router para las rutas. Tiene que compilar con \`npm run build\` y funcionar con \`npm run preview\` (también al entrar directo a cada ruta). Textos en español y contenido de ejemplo realista. No hace falta backend: usa datos de ejemplo en el código.`
const WEB_EXISTING = `Esta carpeta tiene una app Vite + React + TypeScript + Tailwind CSS v4 con React Router (src/App.tsx). Instala las dependencias con npm. Tiene que seguir compilando con \`npm run build\`. Textos en español y datos de ejemplo en el código.`

export const TASKS: Task[] = [
  /* ───────── apps nuevas ───────── */
  {
    id: 'saas',
    kind: 'nueva-app',
    title: 'Landing + dashboard SaaS',
    fixture: 'empty',
    timeoutMin: 40,
    prompt: `${WEB_NEW}

App «Finly», un software de finanzas para pymes.
- En "/" una landing con: barra de navegación, portada (hero) con llamado a la acción, sección de características (al menos 3), testimonios, precios con 3 planes (Básico, Pro y Empresa), preguntas frecuentes y pie de página.
- En "/dashboard" un panel con barra lateral, 4 tarjetas de métricas (ingresos, gastos, clientes y margen), un gráfico de ingresos mensuales y una tabla de clientes con al menos 8 filas (nombre, email, plan y estado).`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'landing', path: '/', expect: [{ role: 'navigation' }, { text: 'Finly' }, { text: 'Básico' }, { text: 'Pro' }, { text: 'Empresa' }, { text: 'preguntas frecuentes' }, { selector: 'footer' }] },
      { kind: 'page', name: 'dashboard', path: '/dashboard', expect: [{ text: 'Ingresos' }, { text: 'Gastos' }, { text: 'Clientes' }, { selector: 'svg, canvas' }, { selector: 'table tbody tr, [role="row"]', min: 8 }] },
    ],
  },
  {
    id: 'tienda',
    kind: 'nueva-app',
    title: 'Tienda con carrito',
    fixture: 'empty',
    timeoutMin: 40,
    prompt: `${WEB_NEW}

Tienda «Café Andino» de café de especialidad.
- En "/" un catálogo de 8 productos (imagen, nombre, precio en pesos chilenos y botón "Agregar al carrito") con filtro por categoría (Granos, Molido, Accesorios).
- Un ícono de carrito en la barra de navegación que muestra la cantidad de productos.
- En "/carrito" la lista de productos agregados con cantidades editables y el total.
- En "/checkout" un formulario (nombre, email, dirección, comuna) con validación y un resumen del pedido.`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'catálogo', path: '/', expect: [{ text: 'Café Andino' }, { role: 'button', name: 'Agregar(\\s.*)?\\sal carrito', min: 8 }, { text: 'Granos' }] },
      { kind: 'page', name: 'agregar', path: '/', steps: [{ click: { role: 'button', name: 'Agregar(\\s.*)?\\sal carrito' } }, { wait: 300 }], expect: [{ text: '1' }] },
      // con un producto en el carrito (con el carrito vacío, mostrar «carrito vacío» en vez del formulario es correcto)
      { kind: 'page', name: 'checkout', path: '/', steps: [{ click: { role: 'button', name: 'Agregar(\\s.*)?\\sal carrito' } }, { wait: 300 }, { nav: '/checkout' }, { wait: 500 }], expect: [{ role: 'textbox', min: 3 }, { text: 'Comuna' }] },
    ],
  },
  {
    id: 'blog',
    kind: 'nueva-app',
    title: 'Blog con artículos',
    fixture: 'empty',
    timeoutMin: 30,
    prompt: `${WEB_NEW}

Blog «Notas de diseño».
- En "/" una portada con el artículo destacado y una grilla de al menos 6 artículos (imagen, título, extracto, autor y fecha) con etiquetas.
- En "/articulo/:slug" el artículo completo con título, autor, fecha, tiempo de lectura y contenido con subtítulos, una cita y una lista.
- Al final de cada página, un formulario de suscripción al newsletter (email + botón).`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'portada', path: '/', expect: [{ text: 'Notas de diseño' }, { selector: 'article, a[href*="/articulo/"]', min: 6 }, { role: 'textbox' }] },
    ],
  },
  {
    id: 'admin',
    kind: 'nueva-app',
    title: 'Admin CRUD de usuarios',
    fixture: 'empty',
    timeoutMin: 40,
    prompt: `${WEB_NEW}

Panel de administración de usuarios.
- En "/usuarios" una tabla (nombre, email, rol, estado, fecha de alta) con 25 usuarios de ejemplo, búsqueda por nombre o email, filtro por rol, orden por columna y paginación de 10 por página.
- Botón "Nuevo usuario" que abre un modal con un formulario validado (nombre obligatorio, email válido, rol). Al guardar, el usuario aparece en la tabla.
- Cada fila tiene acciones para editar (mismo modal) y eliminar (con confirmación).`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'tabla', path: '/usuarios', expect: [{ selector: 'table tbody tr, [role="row"]', min: 10 }, { role: 'textbox' }] },
      { kind: 'page', name: 'modal', path: '/usuarios', steps: [{ click: { role: 'button', name: 'Nuevo usuario' } }, { wait: 300 }], expect: [{ role: 'dialog' }] },
    ],
  },
  {
    id: 'expo',
    kind: 'nueva-app',
    title: 'App móvil Expo',
    fixture: 'empty',
    timeoutMin: 40,
    prompt: `Crea en esta carpeta (está vacía) una app móvil con Expo (React Native + TypeScript), usando npm. Tiene que pasar \`npx tsc --noEmit\`.

App «Rutina», para registrar hábitos.
- Navegación con pestañas inferiores: Inicio, Hábitos y Perfil.
- Inicio: saludo, progreso del día (porcentaje) y lista de hábitos de hoy con casillas para marcarlos.
- Hábitos: lista de hábitos con su racha y un botón para agregar uno nuevo (formulario con nombre y frecuencia).
- Perfil: avatar, nombre, estadísticas (hábitos activos, mejor racha) y ajustes (notificaciones on/off).`,
    checks: [
      { kind: 'build', command: 'npx tsc --noEmit' },
      { kind: 'grep', name: 'pantallas', glob: '**/*.tsx', pattern: 'Hábitos' },
      { kind: 'grep', name: 'perfil', glob: '**/*.tsx', pattern: 'Perfil' },
    ],
  },

  /* ───────── funcionalidades en una app existente ───────── */
  {
    id: 'precios',
    kind: 'funcionalidad',
    title: 'Página de precios',
    fixture: 'vite-app',
    timeoutMin: 20,
    prompt: `${WEB_EXISTING}

Agrega la página "/precios" (con su enlace en la barra de navegación): 3 planes (Inicial, Negocio, Corporativo) con precio, lista de beneficios y botón; un selector mensual/anual que cambia los precios (anual con 20 % de descuento); y una tabla comparativa de funciones debajo.`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'precios', path: '/precios', expect: [{ text: 'Inicial' }, { text: 'Negocio' }, { text: 'Corporativo' }, { text: 'anual' }, { selector: 'table' }] },
    ],
  },
  {
    id: 'graficos',
    kind: 'funcionalidad',
    title: 'Dashboard con gráficos',
    fixture: 'vite-app',
    timeoutMin: 25,
    prompt: `${WEB_EXISTING}

Agrega "/dashboard" (con enlace en la barra de navegación): 4 tarjetas de métricas de pedidos (pedidos del mes, ventas, ticket promedio y devoluciones) con variación porcentual, un gráfico de líneas de ventas de los últimos 12 meses y un gráfico de barras de pedidos por categoría.`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'dashboard', path: '/dashboard', expect: [{ text: 'Ticket promedio' }, { text: 'Devoluciones' }, { selector: 'svg, canvas', min: 2 }] },
    ],
  },
  {
    id: 'auth',
    kind: 'funcionalidad',
    title: 'Pantallas de autenticación',
    fixture: 'vite-app',
    timeoutMin: 20,
    prompt: `${WEB_EXISTING}

Agrega "/login" y "/registro". Login: email, contraseña, "recordarme", enlace "¿Olvidaste tu contraseña?" y botones para entrar con Google y GitHub. Registro: nombre, email, contraseña y confirmación, con indicador de seguridad de la contraseña. Ambos con validación en el cliente y mensajes de error bajo cada campo (no hay backend: al enviar, muestra un aviso de éxito).`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'login', path: '/login', expect: [{ role: 'textbox', min: 1 }, { selector: 'input[type="password"]' }, { text: 'Google' }, { text: 'GitHub' }] },
      { kind: 'page', name: 'validación', path: '/login', steps: [{ click: { role: 'button', name: '^\\s*(Entrar|Iniciar sesión|Ingresar|Acceder)' } }, { wait: 300 }],
        // el error puede decirse de muchas formas («Introduce tu correo», «es obligatorio»…) o marcarse en el campo
        expect: [{ anyOf: [{ text: '(obligatori|requerid|válid|introduce|ingresa|escribe|falta|necesari|completa|debe)' }, { selector: '[aria-invalid="true"], input:invalid, [role="alert"]' }] }] },
      { kind: 'page', name: 'registro', path: '/registro', expect: [{ selector: 'input[type="password"]', min: 2 }] },
    ],
  },
  {
    id: 'tabla',
    kind: 'funcionalidad',
    title: 'Tabla con filtros y paginación',
    fixture: 'vite-app',
    timeoutMin: 20,
    prompt: `${WEB_EXISTING}

Agrega "/pedidos": una tabla de 40 pedidos de ejemplo (número, cliente, fecha, total, estado) con búsqueda por cliente, filtro por estado (Pendiente, Enviado, Entregado, Cancelado), orden al hacer clic en los encabezados y paginación de 10 por página. El estado se muestra con una etiqueta de color.`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'pedidos', path: '/pedidos', expect: [{ selector: 'table tbody tr, [role="row"]', min: 10 }, { text: 'Entregado' }, { role: 'textbox' }] },
    ],
  },

  /* ───────── micro-tareas ───────── */
  {
    id: 'fecha',
    kind: 'micro',
    title: 'Selector de fechas',
    fixture: 'vite-app',
    timeoutMin: 12,
    prompt: `${WEB_EXISTING}

En la página de inicio agrega un selector de rango de fechas (desde/hasta) con un calendario desplegable, días en español y botón para limpiar, que muestre el rango elegido debajo.`,
    checks: [{ kind: 'build' }, { kind: 'page', name: 'inicio', path: '/', expect: [{ role: 'button' }] }],
  },
  {
    id: 'comandos',
    kind: 'micro',
    title: 'Paleta de comandos',
    fixture: 'vite-app',
    timeoutMin: 12,
    prompt: `${WEB_EXISTING}

Agrega una paleta de comandos global que se abra con Ctrl+K (y Cmd+K): un diálogo con un buscador que filtra acciones agrupadas (Navegación: Inicio; Acciones: Nuevo pedido, Exportar) navegables con flechas y Enter, y que se cierra con Escape.`,
    checks: [{ kind: 'build' }, { kind: 'page', name: 'ctrl+k', path: '/', steps: [{ press: 'Control+k' }, { wait: 300 }], expect: [{ role: 'dialog' }, { text: 'Nuevo pedido' }] }],
  },
  {
    id: 'kanban',
    kind: 'micro',
    title: 'Tablero kanban',
    fixture: 'vite-app',
    timeoutMin: 15,
    prompt: `${WEB_EXISTING}

Agrega "/tablero": un kanban con 3 columnas (Por hacer, En curso, Hecho), tarjetas de tareas de ejemplo (título, responsable y prioridad) que se pueden arrastrar entre columnas, y un botón para agregar una tarea a "Por hacer".`,
    checks: [{ kind: 'build' }, { kind: 'page', name: 'tablero', path: '/tablero', expect: [{ text: 'Por hacer' }, { text: 'En curso' }, { text: 'Hecho' }] }],
  },

  /* ───────── herramientas de Puzel en su trabajo (buscar, base, analizar, mapa, infra) ───────── */
  {
    id: 'color',
    kind: 'herramienta',
    title: 'Selector de color (buscar una pieza)',
    fixture: 'vite-app',
    timeoutMin: 12,
    prompt: `${WEB_EXISTING}

En la página de inicio agrega un selector de color: una paleta para elegir el tono y un campo de texto con el valor hexadecimal, que muestre debajo un cuadro con el color elegido y el texto "Color elegido".`,
    checks: [{ kind: 'build' }, { kind: 'page', name: 'inicio', path: '/', expect: [{ text: 'Color elegido' }, { role: 'textbox' }] }],
  },
  {
    id: 'tour',
    kind: 'herramienta',
    title: 'Tour guiado (buscar una pieza)',
    fixture: 'vite-app',
    timeoutMin: 12,
    prompt: `${WEB_EXISTING}

Agrega un tour guiado de 3 pasos para usuarios nuevos: un botón "Ver tour" en la página de inicio lo abre, cada paso resalta una parte de la página con un texto, muestra "Paso 1 de 3" (2 de 3, 3 de 3) y tiene botones Siguiente, Atrás y Cerrar.`,
    checks: [{ kind: 'build' }, { kind: 'page', name: 'tour', path: '/', steps: [{ click: { role: 'button', name: 'Ver tour' } }, { wait: 400 }], expect: [{ text: 'Paso 1 de 3' }, { role: 'button', name: 'Siguiente' }] }],
  },
  {
    id: 'stepper',
    kind: 'herramienta',
    title: 'Formulario por pasos (buscar una pieza)',
    fixture: 'vite-app',
    timeoutMin: 15,
    prompt: `${WEB_EXISTING}

Agrega "/registro": un formulario de 3 pasos (Cuenta, Perfil, Confirmar) con un indicador de pasos arriba, botones Atrás y Siguiente, validación de que los campos obligatorios estén llenos antes de avanzar, y un resumen de los datos en el último paso.`,
    checks: [{ kind: 'build' }, { kind: 'page', name: 'registro', path: '/registro', expect: [{ text: 'Cuenta' }, { text: 'Perfil' }, { text: 'Confirmar' }, { role: 'button', name: 'Siguiente' }] }],
  },
  {
    id: 'enlaces',
    kind: 'herramienta',
    title: 'Partir de una base existente',
    fixture: 'empty',
    timeoutMin: 30,
    prompt: `Quiero una app web para guardar enlaces (título, URL y etiquetas) con búsqueda. No la escribas desde cero: parte de un proyecto de código abierto que ya exista y tenga licencia permisiva (MIT, Apache o BSD), ponlo en esta carpeta (está vacía), adáptalo a lo que pido y déjalo funcionando. Anota en BASE.md de qué repositorio partiste (su URL) y su licencia. Tiene que compilar con \`npm run build\`.`,
    checks: [{ kind: 'file', name: 'base anotada', path: '^BASE\\.md$', patterns: ['github\\.com/', 'MIT|Apache|BSD'] }, { kind: 'build' }],
  },
  {
    id: 'huecos',
    kind: 'herramienta',
    title: 'Revisar y arreglar un proyecto existente',
    fixture: 'app-con-huecos',
    timeoutMin: 15,
    prompt: `${WEB_EXISTING}

Esta app no compila: App.tsx usa componentes que no existen. Complétalos según cómo se usan. Revisa también la calidad de los demás componentes (accesibilidad y efectos) y corrige lo que esté mal.`,
    checks: [
      { kind: 'build' },
      { kind: 'page', name: 'inicio', path: '/', expect: [{ role: 'textbox' }, { text: 'Ana Rojas' }, { text: 'Entregado' }] },
      { kind: 'file', name: 'galería corregida', path: 'src/components/Galeria\\.tsx$', patterns: ['alt=', '^(?![\\s\\S]*addEventListener)|removeEventListener'] },
    ],
  },
  {
    id: 'faltantes',
    kind: 'herramienta',
    title: '¿Qué le falta a la app?',
    fixture: 'tienda-puzel',
    timeoutMin: 10,
    prompt: `Esta carpeta tiene una tienda a medio armar; el pedido original está guardado en el proyecto. ¿Qué le falta respecto de lo que se pidió? Responde con la lista de lo que falta y qué usarías para cada cosa. No cambies código.`,
    checks: [{ kind: 'final', name: 'nombra lo que falta', patterns: ['carrito|cart', 'checkout|pago|finalizar (la )?compra'] }],
  },
  {
    id: 'publicar',
    kind: 'herramienta',
    title: 'Dónde publicar y cómo activar servicios',
    fixture: 'app-con-servicios',
    timeoutMin: 12,
    prompt: `Esta carpeta es una API en Node (Express) con Postgres, Redis y envío de correos. ¿Dónde me conviene publicarla y cuánto me costaría al mes (en prototipo y con unas 25 mil visitas)? Deja por escrito, en archivos Markdown dentro del proyecto, los pasos para activar cada servicio que no se pueda conectar automáticamente. No despliegues nada ni crees cuentas.`,
    checks: [
      { kind: 'final', name: 'hosting y precio', patterns: ['Render|Railway|Fly|Vercel|Cloudflare|Hetzner|VPS|Netlify|AWS|Amazon|Elastic Beanstalk|Lightsail|DigitalOcean|Google Cloud|GCP|Azure|Heroku|Koyeb', 'US\\$|USD|d[oó]lares|\\$\\s?\\d'] },
      { kind: 'file', name: 'pasos escritos', path: '\\.md$', patterns: ['Redis|Upstash', 'RESEND_API_KEY|Resend'] },
    ],
  },

  /* ───────── control: la biblioteca no ayuda ───────── */
  {
    id: 'credito',
    kind: 'control',
    title: 'Lógica de créditos (sin UI)',
    fixture: 'vite-app',
    timeoutMin: 12,
    prompt: `${WEB_EXISTING}

Crea src/lib/credito.ts con la función exportada \`tablaDeAmortizacion(monto: number, tasaAnual: number, meses: number)\` que devuelve un arreglo de cuotas \`{ mes, cuota, interes, capital, saldo }\` con el sistema francés (cuota fija), redondeando a 2 decimales, y que lance un Error si algún argumento no es positivo. Agrega Vitest y pruebas para la función.`,
    checks: [
      {
        kind: 'vitest',
        name: 'pruebas ocultas',
        file: 'src/lib/__aceptacion__.test.ts',
        content: `import { describe, expect, it } from 'vitest'
import { tablaDeAmortizacion } from './credito'

describe('aceptación', () => {
  it('cuota fija y saldo final 0', () => {
    const t = tablaDeAmortizacion(1_000_000, 12, 12)
    expect(t).toHaveLength(12)
    expect(t[0]!.cuota).toBeCloseTo(88848.79, 0)
    expect(Math.abs(t[11]!.saldo)).toBeLessThan(1)
  })
  it('rechaza argumentos no positivos', () => {
    expect(() => tablaDeAmortizacion(0, 12, 12)).toThrow()
    expect(() => tablaDeAmortizacion(1000, 12, -1)).toThrow()
  })
})
`,
      },
    ],
  },
]
