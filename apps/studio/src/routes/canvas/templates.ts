/**
 * Plantillas de página del canvas: landing, dashboard, login y perfil móvil.
 *
 * Solo usan primitivas propias (+ un bloque Custom JSX en el dashboard), así que siempre se
 * renderizan igual en el canvas y en el código exportado, y no dependen de que un item del
 * registry esté probado. Cada llamada a `build()` crea ids nuevos.
 */
import { PRIMITIVES_BY_NAME } from '@puzel/exporter'
import { t } from '@/lib/idioma'

type Props = Record<string, unknown>
export type TemplateNode = { type: string; props: Props }
export type TemplateData = { root: { props: { title: string } }; content: TemplateNode[] }

export interface PageTemplate {
  id: 'landing' | 'dashboard' | 'login' | 'mobile-profile'
  name: string
  description: string
  /** nombre de ícono lucide-react para el menú */
  icon: 'layout-template' | 'layout-dashboard' | 'log-in' | 'smartphone'
  /** viewport con el que se abre (ancho en px; 'desktop' = 1280) */
  viewport: 'phone' | 'desktop'
  build: () => TemplateData
}

const img = (id: string, w = 1200, h?: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=80`

/** Constructor con ids únicos y defaults de cada primitiva. */
function builder() {
  let n = 0
  const salt = Math.random().toString(36).slice(2, 7)
  const node = (type: string, props: Props = {}): TemplateNode => {
    const def = PRIMITIVES_BY_NAME.get(type)
    if (!def) throw new Error(`Plantilla: primitiva desconocida ${type}`)
    return { type, props: { ...def.defaultProps, ...props, id: `${type}-${salt}${++n}` } }
  }
  return {
    section: (props: Props, children: TemplateNode[]) => node('Section', { ...props, children }),
    container: (props: Props, children: TemplateNode[]) => node('Container', { ...props, children }),
    stack: (props: Props, items: TemplateNode[]) => node('Stack', { ...props, items }),
    grid: (props: Props, items: TemplateNode[]) => node('Grid', { ...props, items }),
    card: (props: Props, children: TemplateNode[]) => node('Card', { ...props, children }),
    columns: (props: Props, col1: TemplateNode[], col2: TemplateNode[], col3: TemplateNode[] = []) => node('Columns', { ...props, col1, col2, col3 }),
    heading: (text: string, props: Props = {}) => node('Heading', { text, ...props }),
    text: (text: string, props: Props = {}) => node('Text', { text, ...props }),
    button: (label: string, props: Props = {}) => node('Button', { label, ...props }),
    badge: (text: string, props: Props = {}) => node('Badge', { text, ...props }),
    icon: (icon: string, props: Props = {}) => node('Icon', { icon, ...props }),
    image: (src: string, alt: string, props: Props = {}) => node('Image', { src, alt, ...props }),
    input: (props: Props) => node('Input', props),
    divider: (props: Props = {}) => node('Divider', props),
    spacer: (size = 'md') => node('Spacer', { size }),
    custom: (componentName: string, code: string) => node('CustomJSX', { componentName, code }),
  }
}

/* ───────────────────────────── landing ───────────────────────────── */

function landing(): TemplateData {
  const b = builder()
  const feature = (icon: string, title: string, body: string) =>
    b.card({ padding: 'md', gap: '3' }, [b.icon(icon, { size: 28 }), b.heading(title, { level: 'h3', size: 'sm', weight: 'semibold' }), b.text(body, { size: 'sm' })])
  const plan = (name: string, price: string, body: string, perks: string, highlight: boolean) =>
    b.card({ padding: 'lg', gap: '4', variant: highlight ? 'elevated' : 'default' }, [
      b.stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [
        b.heading(name, { level: 'h3', size: 'sm', weight: 'semibold' }),
        ...(highlight ? [b.badge('Más elegido', { variant: 'default' })] : []),
      ]),
      b.heading(price, { level: 'h4', size: 'xl', weight: 'extrabold' }),
      b.text(body, { size: 'sm' }),
      b.divider({ spacing: 'sm' }),
      b.text(perks, { size: 'sm', tone: 'default' }),
      b.button(highlight ? 'Elegir Pro' : `Elegir ${name}`, { variant: highlight ? 'default' : 'outline', fullWidth: true }),
    ])

  return {
    root: { props: { title: 'Nébula — Landing' } },
    content: [
      b.section({ paddingY: 'sm' }, [
        b.container({ maxWidth: '2xl' }, [
          b.stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [
            b.stack({ direction: 'horizontal', gap: '2', align: 'center' }, [b.icon('lucide:hexagon', { size: 28 }), b.heading('Nébula', { level: 'h4', size: 'md' })]),
            b.stack({ direction: 'horizontal', gap: '2', align: 'center' }, [
              b.button('Funciones', { variant: 'ghost', size: 'sm', href: '#funciones' }),
              b.button('Precios', { variant: 'ghost', size: 'sm', href: '#precios' }),
              b.button('Probar gratis', { size: 'sm' }),
            ]),
          ]),
        ]),
      ]),
      b.section({ background: 'gradient', paddingY: 'xl' }, [
        b.container({ maxWidth: 'lg' }, [
          b.stack({ align: 'center', gap: '6' }, [
            b.badge('Nuevo · versión 2.0', { variant: 'outline', icon: 'lucide:sparkles' }),
            b.heading('Lanza tu producto en días, no en meses', { level: 'h1', align: 'center', weight: 'extrabold' }),
            b.text('Nébula reúne autenticación, pagos, analítica y un panel de administración en una sola plataforma, para que tu equipo se concentre en lo que hace único a tu producto.', {
              size: 'lg',
              align: 'center',
              maxWidth: 'wide',
            }),
            b.stack({ direction: 'horizontal', gap: '3', justify: 'center', wrap: true }, [
              b.button('Empezar gratis', { size: 'lg', icon: 'lucide:arrow-right' }),
              b.button('Ver demo', { size: 'lg', variant: 'outline', icon: 'lucide:play' }),
            ]),
            b.spacer('sm'),
            b.image(img('1460925895917-afdab827c52f'), 'Panel de analítica en una laptop', { aspect: 'video', rounded: '2xl', shadow: true }),
          ]),
        ]),
      ]),
      b.section({ anchor: 'funciones' }, [
        b.container({}, [
          b.stack({ align: 'center', gap: '3' }, [
            b.heading('Todo lo que necesitas para crecer', { align: 'center' }),
            b.text('Herramientas listas para producción, con buenas prácticas de seguridad desde el primer día.', { align: 'center', maxWidth: 'prose' }),
          ]),
          b.spacer('lg'),
          b.grid({ colsMobile: '1', colsTablet: '2', colsDesktop: '3', gap: '6' }, [
            feature('lucide:zap', 'Rápido por defecto', 'Páginas estáticas, imágenes optimizadas y caché en el borde sin configurar nada.'),
            feature('lucide:shield-check', 'Seguro', 'Autenticación con MFA, roles y registros de auditoría incluidos.'),
            feature('lucide:layers', 'Componentes listos', 'Más de 3.000 componentes del libro para armar cualquier pantalla.'),
            feature('lucide:gauge', 'Analítica en tiempo real', 'Métricas de uso, embudos y retención en un panel claro.'),
            feature('lucide:globe', 'Multi-idioma', 'Traduce tu producto a cualquier idioma con un par de clics.'),
            feature('lucide:puzzle', 'Integraciones', 'Conecta Stripe, Slack, GitHub y cientos de servicios más.'),
          ]),
        ]),
      ]),
      b.section({ background: 'muted', anchor: 'precios' }, [
        b.container({ maxWidth: 'lg' }, [
          b.stack({ align: 'center', gap: '3' }, [b.heading('Precios simples', { align: 'center' }), b.text('Sin costos ocultos. Cancela cuando quieras.', { align: 'center' })]),
          b.spacer('lg'),
          b.grid({ colsMobile: '1', colsTablet: '3', colsDesktop: '3', gap: '6' }, [
            plan('Básico', '$0', 'Para proyectos personales.', '✓ 1 proyecto\n✓ 1.000 usuarios\n✓ Soporte de la comunidad', false),
            plan('Pro', '$19/mes', 'Para equipos que están creciendo.', '✓ Proyectos ilimitados\n✓ 50.000 usuarios\n✓ Soporte prioritario', true),
            plan('Empresa', 'A medida', 'Para organizaciones grandes.', '✓ SSO y SLA\n✓ Usuarios ilimitados\n✓ Gerente de cuenta', false),
          ]),
        ]),
      ]),
      b.section({ background: 'primary' }, [
        b.container({ maxWidth: 'md' }, [
          b.stack({ align: 'center', gap: '4' }, [
            b.heading('¿Listo para empezar?', { align: 'center' }),
            b.text('Crea tu cuenta en menos de un minuto. No pedimos tarjeta de crédito.', { align: 'center', tone: 'default' }),
            b.button('Crear cuenta gratis', { variant: 'secondary', size: 'lg' }),
          ]),
        ]),
      ]),
      b.section({ paddingY: 'sm' }, [
        b.container({ maxWidth: '2xl' }, [
          b.stack({ direction: 'responsive', justify: 'between', align: 'center', gap: '3' }, [
            b.text('© 2026 Nébula. Todos los derechos reservados.', { size: 'sm' }),
            b.stack({ direction: 'horizontal', gap: '1' }, [
              b.button('GitHub', { variant: 'ghost', size: 'sm', icon: 'tabler:brand-github', href: 'https://github.com' }),
              b.button('X', { variant: 'ghost', size: 'sm', icon: 'tabler:brand-x', href: 'https://x.com' }),
            ]),
          ]),
        ]),
      ]),
    ],
  }
}

/* ───────────────────────────── dashboard ───────────────────────────── */

const CHART_JSX = `const meses = [
  { mes: "Ene", valor: 42 },
  { mes: "Feb", valor: 58 },
  { mes: "Mar", valor: 51 },
  { mes: "Abr", valor: 73 },
  { mes: "May", valor: 66 },
  { mes: "Jun", valor: 88 },
  { mes: "Jul", valor: 79 },
  { mes: "Ago", valor: 95 },
]

export default function GraficoVentas() {
  return (
    <div className="flex h-56 items-end gap-2 pt-4">
      {meses.map((m) => (
        <div key={m.mes} className="flex flex-1 flex-col items-center gap-2">
          <div
            className="w-full rounded-t-md bg-primary/80 transition-colors hover:bg-primary"
            style={{ height: \`\${m.valor * 2}px\` }}
            title={\`\${m.mes}: \${m.valor} mil\`}
          />
          <span className="text-xs text-muted-foreground">{m.mes}</span>
        </div>
      ))}
    </div>
  )
}
`

function dashboard(): TemplateData {
  const b = builder()
  const kpi = (label: string, icon: string, value: string, delta: string, good: boolean) =>
    b.card({ padding: 'md', gap: '2' }, [
      b.stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [b.text(label, { size: 'sm', weight: 'medium' }), b.icon(icon, { size: 18 })]),
      b.heading(value, { level: 'h3', size: 'lg' }),
      b.badge(delta, { variant: good ? 'success' : 'destructive', icon: good ? 'lucide:trending-up' : 'lucide:trending-down' }),
    ])
  const sale = (name: string, email: string, amount: string) =>
    b.stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [
      b.stack({ direction: 'horizontal', gap: '3', align: 'center' }, [
        b.icon('lucide:circle-user', { size: 32 }),
        b.stack({ gap: '0' }, [b.text(name, { size: 'sm', weight: 'medium', tone: 'default' }), b.text(email, { size: 'xs' })]),
      ]),
      b.text(amount, { size: 'sm', weight: 'semibold', tone: 'default' }),
    ])
  return {
    root: { props: { title: 'Panel de ventas' } },
    content: [
      b.section({ paddingY: 'sm' }, [
        b.container({ maxWidth: '2xl' }, [
          b.stack({ direction: 'responsive', justify: 'between', align: 'center', gap: '4' }, [
            b.stack({ gap: '1' }, [b.heading('Panel de ventas', { level: 'h1', size: 'lg' }), b.text('Resumen de los últimos 30 días', { size: 'sm' })]),
            b.stack({ direction: 'horizontal', gap: '2', align: 'center' }, [
              b.input({ label: '', name: 'buscar', inputType: 'search', placeholder: 'Buscar pedidos…' }),
              b.button('Exportar', { variant: 'outline', icon: 'lucide:download' }),
            ]),
          ]),
          b.spacer('md'),
          b.grid({ colsMobile: '1', colsTablet: '2', colsDesktop: '4', gap: '4' }, [
            kpi('Ingresos', 'lucide:dollar-sign', '$45.231.890', '+20,1 % vs. mes anterior', true),
            kpi('Suscripciones', 'lucide:users', '+2.350', '+180,1 %', true),
            kpi('Ventas', 'lucide:credit-card', '12.234', '+19 %', true),
            kpi('Cancelaciones', 'lucide:activity', '573', '+4 %', false),
          ]),
          b.spacer('sm'),
          b.columns(
            { layout: '2-1', gap: '4', align: 'stretch' },
            [b.card({ padding: 'md', gap: '2' }, [b.heading('Ventas por mes', { level: 'h3', size: 'sm', weight: 'semibold' }), b.text('Miles de pesos', { size: 'xs' }), b.custom('GraficoVentas', CHART_JSX)])],
            [
              b.card({ padding: 'md', gap: '4' }, [
                b.stack({ gap: '1' }, [b.heading('Ventas recientes', { level: 'h3', size: 'sm', weight: 'semibold' }), b.text('Hiciste 265 ventas este mes.', { size: 'xs' })]),
                sale('Olivia Martín', 'olivia@correo.cl', '+$1.999'),
                sale('Jackson Lee', 'jackson@correo.cl', '+$39'),
                sale('Isabel Núñez', 'isabel@correo.cl', '+$299'),
                sale('William Kim', 'will@correo.cl', '+$99'),
                sale('Sofía Dávila', 'sofia@correo.cl', '+$39'),
              ]),
            ],
          ),
        ]),
      ]),
    ],
  }
}

/* ───────────────────────────── login ───────────────────────────── */

function login(): TemplateData {
  const b = builder()
  return {
    root: { props: { title: 'Iniciar sesión' } },
    content: [
      b.section({ background: 'muted', minHeight: 'screen', paddingY: 'lg' }, [
        b.container({ maxWidth: 'sm' }, [
          b.card({ variant: 'elevated', padding: 'lg', gap: '6', rounded: '2xl' }, [
            b.stack({ align: 'center', gap: '2' }, [
              b.icon('lucide:hexagon', { size: 40 }),
              b.heading('Bienvenido de vuelta', { level: 'h1', size: 'lg', align: 'center' }),
              b.text('Ingresa a tu cuenta para continuar', { size: 'sm', align: 'center' }),
            ]),
            b.stack({ gap: '4' }, [
              b.input({ label: 'Correo electrónico', name: 'email', inputType: 'email', placeholder: 'tu@correo.com', required: true }),
              b.input({ label: 'Contraseña', name: 'password', inputType: 'password', placeholder: '••••••••', hint: 'Mínimo 8 caracteres', required: true }),
              b.button('Iniciar sesión', { fullWidth: true }),
              b.button('¿Olvidaste tu contraseña?', { variant: 'link', size: 'sm', href: '#recuperar' }),
            ]),
            b.divider({ spacing: 'none' }),
            b.stack({ gap: '2' }, [
              b.button('Continuar con Google', { variant: 'outline', fullWidth: true, icon: 'logos:google-icon' }),
              b.button('Continuar con GitHub', { variant: 'outline', fullWidth: true, icon: 'tabler:brand-github' }),
            ]),
            b.stack({ direction: 'horizontal', gap: '1', justify: 'center', align: 'center', wrap: true }, [
              b.text('¿No tienes cuenta?', { as: 'span', size: 'sm' }),
              b.button('Regístrate', { variant: 'link', size: 'sm', href: '#registro' }),
            ]),
          ]),
        ]),
      ]),
    ],
  }
}

/* ───────────────────────────── perfil móvil ───────────────────────────── */

function mobileProfile(): TemplateData {
  const b = builder()
  const stat = (value: string, label: string) => b.stack({ align: 'center', gap: '0' }, [b.heading(value, { level: 'h3', size: 'md', align: 'center' }), b.text(label, { size: 'xs', align: 'center' })])
  const contact = (icon: string, value: string) =>
    b.stack({ direction: 'horizontal', gap: '3', align: 'center' }, [b.icon(icon, { size: 18 }), b.text(value, { size: 'sm', tone: 'default' })])
  return {
    root: { props: { title: 'Perfil' } },
    content: [
      b.section({ background: 'primary', paddingY: 'none', paddingX: 'sm' }, [
        b.stack({ direction: 'horizontal', justify: 'between', align: 'center' }, [
          b.button('', { variant: 'ghost', size: 'sm', icon: 'lucide:arrow-left', href: '#volver' }),
          b.heading('Perfil', { level: 'h4', size: 'md' }),
          b.button('', { variant: 'ghost', size: 'sm', icon: 'lucide:settings' }),
        ]),
      ]),
      b.section({ paddingY: 'sm', paddingX: 'sm' }, [
        b.stack({ align: 'center', gap: '3' }, [
          b.image(img('1494790108377-be9c29b29330', 192, 192), 'Foto de perfil de Valentina', { width: 'auto', aspect: 'square', rounded: 'full', shadow: true }),
          b.stack({ align: 'center', gap: '1' }, [
            b.heading('Valentina Rojas', { level: 'h1', size: 'lg', align: 'center' }),
            b.text('Diseñadora UX · Santiago, Chile', { size: 'sm', align: 'center' }),
          ]),
          b.stack({ direction: 'horizontal', gap: '2', justify: 'center' }, [b.badge('Pro', { variant: 'default', icon: 'lucide:star' }), b.badge('Disponible', { variant: 'success' })]),
        ]),
        b.spacer('sm'),
        b.card({ padding: 'sm', gap: '0', variant: 'muted' }, [b.stack({ direction: 'horizontal', justify: 'around', align: 'center' }, [stat('128', 'Proyectos'), stat('4,8 k', 'Seguidores'), stat('312', 'Siguiendo')])]),
        b.spacer('sm'),
        b.stack({ direction: 'horizontal', gap: '2' }, [
          b.button('Seguir', { fullWidth: true, icon: 'lucide:user-plus' }),
          b.button('Mensaje', { variant: 'outline', fullWidth: true, icon: 'lucide:message-circle' }),
        ]),
      ]),
      b.section({ paddingY: 'none', paddingX: 'sm' }, [
        b.heading('Proyectos recientes', { level: 'h2', size: 'sm', weight: 'semibold' }),
        b.spacer('xs'),
        b.grid({ colsMobile: '2', colsTablet: '2', colsDesktop: '2', gap: '3' }, [
          b.image(img('1541701494587-cb58502866ab', 400, 400), 'Proyecto de diseño abstracto', { aspect: 'square', rounded: 'xl' }),
          b.image(img('1550745165-9bc0b252726f', 400, 400), 'Proyecto retro', { aspect: 'square', rounded: 'xl' }),
          b.image(img('1518770660439-4636190af475', 400, 400), 'Proyecto de hardware', { aspect: 'square', rounded: 'xl' }),
          b.image(img('1461749280684-dccba630e2f6', 400, 400), 'Proyecto de código', { aspect: 'square', rounded: 'xl' }),
        ]),
      ]),
      b.section({ paddingY: 'sm', paddingX: 'sm' }, [
        b.card({ padding: 'sm', gap: '3' }, [
          b.heading('Contacto', { level: 'h2', size: 'sm', weight: 'semibold' }),
          contact('lucide:mail', 'valentina@correo.cl'),
          contact('lucide:phone', '+56 9 1234 5678'),
          contact('lucide:map-pin', 'Providencia, Santiago'),
          contact('lucide:link', 'valentina.design'),
        ]),
      ]),
    ],
  }
}

export const TEMPLATES: PageTemplate[] = [
  { id: 'landing', get name() { return t('lienzo-ayuda.plantilla.landing') }, get description() { return t('lienzo-ayuda.plantilla.landing.detalle') }, icon: 'layout-template', viewport: 'desktop', build: landing },
  { id: 'dashboard', get name() { return t('lienzo-ayuda.plantilla.dashboard') }, get description() { return t('lienzo-ayuda.plantilla.dashboard.detalle') }, icon: 'layout-dashboard', viewport: 'desktop', build: dashboard },
  { id: 'login', get name() { return t('lienzo-ayuda.plantilla.login') }, get description() { return t('lienzo-ayuda.plantilla.login.detalle') }, icon: 'log-in', viewport: 'desktop', build: login },
  { id: 'mobile-profile', get name() { return t('lienzo-ayuda.plantilla.mobile-profile') }, get description() { return t('lienzo-ayuda.plantilla.mobile-profile.detalle') }, icon: 'smartphone', viewport: 'phone', build: mobileProfile },
]
