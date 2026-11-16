/**
 * Ajustes a mano para items de Magic UI (se aplican al final de magicui.ts, también con --force).
 * Props editables con defaults sensatos (iguales a los del código fuente salvo textos en español
 * y colores que se ven en tema claro y oscuro), y preview ajustado para el canvas.
 */
import type { Category, ItemInput } from '../../src/schema'

export type Override = {
  title?: string
  categories?: Category[]
  props?: ItemInput['props']
  defaultProps?: Record<string, unknown>
  preview?: Partial<NonNullable<ItemInput['preview']>>
  exportName?: string
}

export const VARIANT_TITLES: Record<string, string> = {
  'marquee-3d': 'Marquee 3D',
  'marquee-logos': 'Marquee de logos',
  'marquee-vertical': 'Marquee vertical',
  'dot-pattern-with-glow-effect': 'Dot Pattern con brillo',
  'dot-pattern-linear-gradient': 'Dot Pattern con degradado',
  'grid-pattern-linear-gradient': 'Grid Pattern con degradado',
  'grid-pattern-dashed': 'Grid Pattern punteado',
  'hexagon-pattern-linear-gradient': 'Hexagon Pattern con degradado',
  'hexagon-pattern-dashed': 'Hexagon Pattern punteado',
  'hexagon-pattern-spacing': 'Hexagon Pattern espaciado',
  'striped-pattern-dashed': 'Striped Pattern punteado',
  'striped-pattern-right': 'Striped Pattern hacia la derecha',
  'flickering-grid-rounded': 'Flickering Grid redondeado',
  'confetti-basic-cannon': 'Confetti · cañón básico',
  'confetti-random-direction': 'Confetti · dirección aleatoria',
  'confetti-fireworks': 'Confetti · fuegos artificiales',
  'confetti-stars': 'Confetti · estrellas',
  'confetti-side-cannons': 'Confetti · cañones laterales',
  'confetti-custom-shapes': 'Confetti · formas propias',
  'confetti-emoji': 'Confetti · emoji',
  'cool-mode-custom': 'Cool Mode · imagen propia',
  'blur-fade-text': 'Blur Fade · texto',
  'backlight-video': 'Backlight · video',
  'backlight-image': 'Backlight · imagen',
  'backlight-svg': 'Backlight · SVG',
  'dither-field-card': 'Dither Field · tarjetas',
  'dither-field-text': 'Dither Field · texto',
  'dither-field-image': 'Dither Field · imagen',
  'dither-field-pointer': 'Dither Field · puntero',
  'dither-field-monochrome': 'Dither Field · monocromo',
  'dither-field-brand': 'Dither Field · colores de marca',
  'dither-field-colors': 'Dither Field · paletas',
  'dither-field-patterns': 'Dither Field · patrones',
  'animated-theme-toggler-square': 'Theme Toggler · cuadrado',
  'animated-theme-toggler-diamond': 'Theme Toggler · diamante',
  'animated-theme-toggler-rectangle': 'Theme Toggler · rectángulo',
  'animated-theme-toggler-hexagon': 'Theme Toggler · hexágono',
  'animated-theme-toggler-triangle': 'Theme Toggler · triángulo',
  'animated-theme-toggler-star': 'Theme Toggler · estrella',
  'animated-theme-toggler-next-themes': 'Theme Toggler · next-themes',
  'hero-video-dialog-top-in-bottom-out': 'Hero Video Dialog · entra arriba, sale abajo',
  'animated-beam-multiple-outputs': 'Animated Beam · múltiples salidas',
  'animated-beam-multiple-inputs': 'Animated Beam · múltiples entradas',
  'animated-beam-bidirectional': 'Animated Beam · bidireccional',
  'animated-beam-unidirectional': 'Animated Beam · unidireccional',
}

const text = (def: string, label = 'Texto'): NonNullable<ItemInput['props']>[string] => ({ type: 'text', label, default: def })
const num = (def: number, label: string, min?: number, max?: number, step?: number): NonNullable<ItemInput['props']>[string] => ({
  type: 'number',
  label,
  default: def,
  ...(min != null ? { min } : {}),
  ...(max != null ? { max } : {}),
  ...(step != null ? { step } : {}),
})
const color = (def: string, label: string): NonNullable<ItemInput['props']>[string] => ({ type: 'color', label, default: def })
const bool = (def: boolean, label: string): NonNullable<ItemInput['props']>[string] => ({ type: 'boolean', label, default: def })

export const OVERRIDES: Record<string, Override> = {
  // ---- texto animado ----
  'aurora-text': { props: { children: text('Magia en movimiento'), speed: num(1, 'Velocidad', 0.1, 5, 0.1) } },
  'animated-gradient-text': {
    props: { children: text('Presentamos Magic UI'), speed: num(1, 'Velocidad', 0.1, 5, 0.1), colorFrom: color('#ffaa40', 'Color inicial'), colorTo: color('#9c40ff', 'Color final') },
  },
  'animated-shiny-text': { props: { children: text('✨ Nuevo: componentes animados'), shimmerWidth: num(100, 'Ancho del brillo', 20, 400) } },
  'line-shadow-text': { props: { children: text('Rápido'), shadowColor: color('#000000', 'Color de la sombra') } },
  'sparkles-text': { props: { children: text('Brillante'), sparklesCount: num(10, 'Cantidad de destellos', 0, 40) } },
  'hyper-text': {
    props: { children: text('Hiper texto'), duration: num(800, 'Duración (ms)', 100, 5000, 50), delay: num(0, 'Retraso (ms)', 0, 5000, 50), animateOnHover: bool(true, 'Animar al pasar el mouse'), startOnView: bool(false, 'Iniciar al entrar en pantalla') },
  },
  'word-rotate': {
    props: { duration: num(2500, 'Duración por palabra (ms)', 500, 10000, 100) },
    defaultProps: { words: ['Diseña', 'Construye', 'Lanza'] },
  },
  'morphing-text': { defaultProps: { texts: ['Hola', 'Morfología', 'Texto', 'Magia'] } },
  'typing-animation': {
    props: {
      children: text('Escribiendo con estilo…'),
      duration: num(100, 'Velocidad (ms por letra)', 10, 500, 10),
      delay: num(0, 'Retraso (ms)', 0, 5000, 50),
      loop: bool(false, 'Repetir'),
      showCursor: bool(true, 'Mostrar cursor'),
      blinkCursor: bool(true, 'Cursor parpadeante'),
      cursorStyle: { type: 'select', label: 'Estilo de cursor', options: ['line', 'block', 'underscore'], default: 'line' },
    },
  },
  'text-animate': {
    props: {
      children: text('Texto que aparece palabra por palabra'),
      animation: { type: 'select', label: 'Animación', options: ['fadeIn', 'blurIn', 'blurInUp', 'blurInDown', 'slideUp', 'slideDown', 'slideLeft', 'slideRight', 'scaleUp', 'scaleDown'], default: 'blurInUp' },
      by: { type: 'select', label: 'Separar por', options: ['text', 'word', 'character', 'line'], default: 'word' },
      delay: num(0, 'Retraso (s)', 0, 5, 0.1),
      duration: num(0.3, 'Duración (s)', 0.1, 5, 0.1),
      once: bool(true, 'Solo una vez'),
    },
  },
  'number-ticker': {
    props: {
      value: num(100, 'Valor', -1e9, 1e9),
      startValue: num(0, 'Valor inicial'),
      direction: { type: 'select', label: 'Dirección', options: ['up', 'down'], default: 'up' },
      delay: num(0, 'Retraso (s)', 0, 10, 0.1),
      decimalPlaces: num(0, 'Decimales', 0, 6),
    },
    defaultProps: { className: 'text-6xl font-semibold tracking-tighter whitespace-pre-wrap' },
  },
  'spinning-text': { props: { children: text('aprende • crea • comparte • '), duration: num(10, 'Duración (s)', 1, 60), reverse: bool(false, 'Invertir'), radius: num(5, 'Radio', 2, 20, 0.5) } },
  'comic-text': { props: { children: text('¡BOOM!'), fontSize: num(5, 'Tamaño (rem)', 1, 12, 0.5) } },
  'kinetic-text': { props: { text: text('Movimiento') } },
  'dia-text-reveal': { props: { children: text('Revela tu mensaje'), duration: num(1.5, 'Duración (s)', 0.2, 10, 0.1), repeat: bool(false, 'Repetir') } },
  'text-reveal': { props: { children: text('Magic UI hará que tu sitio destaque entre los demás.', 'Texto (se revela al hacer scroll)') }, preview: { height: 480 } },
  'text-3d-flip': { props: { children: text('Voltear') } },
  'video-text': { props: { children: text('OCÉANO'), src: text('https://cdn.magicui.design/ocean-small.webm', 'URL del video') }, preview: { height: 280 } },

  // ---- botones ----
  'shimmer-button': {
    props: {
      children: text('Shimmer Button', 'Etiqueta'),
      shimmerColor: color('#ffffff', 'Color del brillo'),
      shimmerSize: text('0.05em', 'Grosor del brillo'),
      shimmerDuration: text('3s', 'Duración'),
      borderRadius: text('100px', 'Radio del borde'),
      background: color('rgba(0, 0, 0, 1)', 'Fondo'),
    },
  },
  'shiny-button': { props: { children: text('Botón brillante', 'Etiqueta') } },
  'pulsating-button': {
    props: {
      children: text('Únete ahora', 'Etiqueta'),
      pulseColor: color('#808080', 'Color del pulso'),
      duration: text('1.5s', 'Duración'),
      distance: text('8px', 'Distancia'),
      variant: { type: 'select', label: 'Variante', options: ['pulse', 'ripple'], default: 'pulse' },
    },
  },
  'rainbow-button': {
    props: { children: text('Comenzar', 'Etiqueta'), variant: { type: 'select', label: 'Variante', options: ['default', 'outline'], default: 'default' }, size: { type: 'select', label: 'Tamaño', options: ['default', 'sm', 'lg', 'icon'], default: 'default' } },
  },
  'interactive-hover-button': { props: { children: text('Pasa el mouse', 'Etiqueta') } },
  'ripple-button': { props: { children: text('Haz clic', 'Etiqueta'), rippleColor: color('#ffffff', 'Color de la onda'), duration: text('600ms', 'Duración') } },

  // ---- efectos / tarjetas ----
  'border-beam': {
    props: {
      size: num(50, 'Tamaño', 10, 300),
      duration: num(6, 'Duración (s)', 1, 30, 0.5),
      delay: num(0, 'Retraso (s)', 0, 10, 0.5),
      colorFrom: color('#ffaa40', 'Color inicial'),
      colorTo: color('#9c40ff', 'Color final'),
      reverse: bool(false, 'Invertir'),
      borderWidth: num(1, 'Grosor del borde', 1, 8),
    },
  },
  'shine-border': { props: { borderWidth: num(1, 'Grosor del borde', 1, 8), duration: num(14, 'Duración (s)', 1, 60) } },
  'neon-gradient-card': { props: { children: { type: 'slot', label: 'Contenido' }, borderSize: num(2, 'Grosor del borde', 0, 10), borderRadius: num(20, 'Radio del borde', 0, 60) } },
  'magic-card': {
    props: {
      children: { type: 'slot', label: 'Contenido' },
      mode: { type: 'select', label: 'Modo', options: ['gradient', 'orb'], default: 'gradient' },
      gradientSize: num(200, 'Tamaño del foco', 50, 600),
      gradientColor: color('#262626', 'Color del foco'),
      gradientOpacity: num(0.8, 'Opacidad del foco', 0, 1, 0.05),
      gradientFrom: color('#9E7AFF', 'Borde: color inicial'),
      gradientTo: color('#FE8BBB', 'Borde: color final'),
    },
  },
  marquee: {
    props: { children: { type: 'slot', label: 'Elementos' }, reverse: bool(false, 'Invertir'), pauseOnHover: bool(false, 'Pausar al pasar el mouse'), vertical: bool(false, 'Vertical'), repeat: num(4, 'Repeticiones', 1, 10) },
  },
  'orbiting-circles': {
    props: { children: { type: 'slot', label: 'Íconos' }, radius: num(160, 'Radio', 20, 400), duration: num(20, 'Duración (s)', 1, 120), reverse: bool(false, 'Invertir'), path: bool(true, 'Mostrar órbita'), iconSize: num(30, 'Tamaño de ícono', 10, 100), speed: num(1, 'Velocidad', 0.1, 5, 0.1) },
    preview: { height: 420 },
  },
  'animated-circular-progress-bar': {
    props: { value: num(60, 'Valor', 0, 100), min: num(0, 'Mínimo'), max: num(100, 'Máximo'), gaugePrimaryColor: color('rgb(79 70 229)', 'Color principal'), gaugeSecondaryColor: color('rgba(0, 0, 0, 0.1)', 'Color de fondo') },
  },
  globe: { preview: { height: 480 } },
  'icon-cloud': { preview: { height: 420 } },
  dock: { preview: { height: 240 } },
  'hero-video-dialog': { preview: { height: 420, layout: 'padded' } },
  safari: { preview: { height: 420, layout: 'padded' } },
  iphone: { preview: { height: 560 } },
  android: { preview: { height: 560 } },
  'bento-grid': { categories: ['layout', 'feature'], preview: { height: 640, layout: 'padded' } },
  'animated-list': { preview: { height: 480 } },
  'file-tree': { exportName: 'Tree', preview: { height: 400 } },
  terminal: { preview: { height: 440 } },
  'scroll-based-velocity': { preview: { height: 300, layout: 'fill' } },

  // ---- fondos ----
  particles: {
    props: { quantity: num(100, 'Cantidad', 10, 500), staticity: num(50, 'Estaticidad', 1, 200), ease: num(50, 'Suavizado', 1, 200), size: num(0.4, 'Tamaño', 0.1, 4, 0.1), color: color('#6366f1', 'Color'), vx: num(0, 'Velocidad X', -2, 2, 0.1), vy: num(0, 'Velocidad Y', -2, 2, 0.1) },
    preview: { height: 400, layout: 'fill' },
  },
  meteors: {
    props: { number: num(20, 'Cantidad', 1, 100), minDuration: num(2, 'Duración mínima (s)', 0.5, 20, 0.5), maxDuration: num(10, 'Duración máxima (s)', 1, 30, 0.5), angle: num(215, 'Ángulo', 0, 360) },
    preview: { height: 400, layout: 'fill' },
  },
  'retro-grid': {
    props: { angle: num(65, 'Ángulo', 0, 90), cellSize: num(60, 'Tamaño de celda', 10, 200), opacity: num(0.5, 'Opacidad', 0, 1, 0.05), lightLineColor: color('gray', 'Líneas (tema claro)'), darkLineColor: color('gray', 'Líneas (tema oscuro)') },
    preview: { height: 400, layout: 'fill' },
  },
  'flickering-grid': {
    props: { squareSize: num(4, 'Tamaño del cuadro', 1, 20), gridGap: num(6, 'Separación', 0, 20), flickerChance: num(0.3, 'Probabilidad de parpadeo', 0, 1, 0.05), color: color('rgb(99, 102, 241)', 'Color'), maxOpacity: num(0.3, 'Opacidad máxima', 0, 1, 0.05) },
    preview: { height: 400, layout: 'fill' },
  },
  ripple: { props: { mainCircleSize: num(210, 'Tamaño del círculo', 50, 500), mainCircleOpacity: num(0.24, 'Opacidad', 0, 1, 0.02), numCircles: num(8, 'Cantidad de círculos', 1, 20) }, preview: { height: 400, layout: 'fill' } },
  'light-rays': { props: { count: num(7, 'Cantidad de rayos', 1, 20), color: color('rgba(160, 210, 255, 0.2)', 'Color'), blur: num(36, 'Desenfoque', 0, 100), speed: num(14, 'Velocidad (s por ciclo)', 2, 60), length: text('70vh', 'Largo') }, preview: { height: 420, layout: 'fill' } },
  'warp-background': {
    props: { children: { type: 'slot', label: 'Contenido' }, perspective: num(100, 'Perspectiva', 20, 400), beamsPerSide: num(3, 'Haces por lado', 1, 10), beamSize: num(5, 'Tamaño del haz (%)', 1, 20), beamDuration: num(3, 'Duración (s)', 0.5, 10, 0.5), gridColor: color('var(--border)', 'Color de la grilla') },
    preview: { height: 420, layout: 'fill' },
  },
  'dot-pattern': { props: { width: num(16, 'Ancho de celda', 4, 64), height: num(16, 'Alto de celda', 4, 64), cr: num(1, 'Radio del punto', 0.5, 6, 0.5), glow: bool(false, 'Brillo animado') }, preview: { height: 360, layout: 'fill' } },
  'grid-pattern': { props: { width: num(40, 'Ancho de celda', 8, 120), height: num(40, 'Alto de celda', 8, 120), strokeDasharray: text('0', 'Patrón de trazo') }, preview: { height: 360, layout: 'fill' } },
  'animated-grid-pattern': {
    props: { width: num(40, 'Ancho de celda', 8, 120), height: num(40, 'Alto de celda', 8, 120), numSquares: num(50, 'Cuadros animados', 1, 200), maxOpacity: num(0.5, 'Opacidad máxima', 0, 1, 0.05), duration: num(4, 'Duración (s)', 0.5, 20, 0.5) },
    preview: { height: 360, layout: 'fill' },
  },
  'hexagon-pattern': {
    props: { radius: num(20, 'Radio', 5, 80), gap: num(0, 'Separación', 0, 40), direction: { type: 'select', label: 'Orientación', options: ['horizontal', 'vertical'], default: 'horizontal' }, strokeDasharray: text('0', 'Patrón de trazo') },
    preview: { height: 360, layout: 'fill' },
  },
  'glyph-matrix': {
    props: { glyphs: text('01·•+*/\\<>=', 'Glifos'), cellSize: num(14, 'Tamaño de celda', 6, 40), mutationRate: num(0.04, 'Tasa de cambio', 0, 1, 0.01), interval: num(90, 'Intervalo (ms)', 16, 1000), fadeBottom: num(0.6, 'Desvanecido inferior', 0, 1, 0.05), color: color('#6B7280', 'Color') },
    preview: { height: 360, layout: 'fill' },
  },
  'dither-field': {
    props: {
      children: { type: 'slot', label: 'Contenido' },
      pattern: { type: 'select', label: 'Patrón', options: ['horizon', 'glow', 'aurora', 'waves', 'clouds'], default: 'horizon' },
      dotSize: num(1, 'Tamaño del punto', 1, 8),
      intensity: num(0.75, 'Intensidad', 0, 1, 0.05),
      speed: num(1, 'Velocidad', 0, 5, 0.1),
      interactive: bool(true, 'Reacciona al mouse'),
    },
    preview: { height: 420, layout: 'fill' },
  },
}
