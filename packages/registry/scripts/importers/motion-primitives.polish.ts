/**
 * Pulido de los items de Motion Primitives (idempotente; corre sin red ni clon):
 *   tsx scripts/importers/motion-primitives.polish.ts
 *
 *  - props: etiqueta en español + `default` tomado del valor por defecto real del componente (AST del archivo
 *    principal); se quitan las props controladas (`open`, `index`) que dejarían el componente congelado.
 *  - demo.tsx: textos visibles traducidos al español (tabla DEMO_ES por item).
 *
 * El importer `motion-primitives.ts` lo llama al final, así que una reimportación no pierde estos cambios.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import type { ItemInput, PropField } from '../../src/schema'
import { ITEMS_DIR } from './shadcn-registry'

const LIB_DIR = join(ITEMS_DIR, 'motion-primitives')

const LABELS: Record<string, string> = {
  children: 'Contenido',
  defaultValue: 'Valor inicial',
  enableHover: 'Activar al pasar el cursor',
  value: 'Valor',
  size: 'Tamaño',
  initialIndex: 'Índice inicial',
  disableDrag: 'Desactivar arrastre',
  attachToParent: 'Seguir dentro del contenedor',
  defaultOpen: 'Abierto al inicio',
  distance: 'Distancia',
  panelHeight: 'Alto del panel',
  magnification: 'Aumento',
  scale: 'Escala',
  duration: 'Duración (s)',
  once: 'Solo una vez',
  gap: 'Separación',
  speed: 'Velocidad',
  speedOnHover: 'Velocidad al pasar el cursor',
  direction: 'Dirección',
  reverse: 'Invertir',
  intensity: 'Intensidad',
  range: 'Alcance',
  actionArea: 'Área de acción',
  blurLayers: 'Capas de desenfoque',
  blurIntensity: 'Intensidad del desenfoque',
  padStart: 'Rellenar con cero',
  decimalSeparator: 'Separador decimal',
  fontSize: 'Tamaño de fuente',
  radius: 'Radio',
  delay: 'Retraso (s)',
  speedReveal: 'Velocidad de aparición',
  speedSegment: 'Velocidad por segmento',
  trigger: 'Activar',
  segmentWrapperClassName: 'Clases del segmento',
  interval: 'Intervalo (s)',
  characterSet: 'Caracteres',
  zDistance: 'Distancia Z',
  xDistance: 'Distancia X',
  yDistance: 'Distancia Y',
  spread: 'Dispersión',
  scaleDistance: 'Escala máxima',
  rotateYDistance: 'Rotación Y',
  rotationFactor: 'Factor de rotación',
  isRevese: 'Invertir',
  activeIndex: 'Índice activo',
}
const CONTROLLED = new Set(['open', 'index'])

/** item → [inglés, español] (el inglés se busca tolerando saltos de línea/espacios) */
const DEMO_ES: Record<string, [string, string][]> = {
  accordion: [
    ['Getting Started', 'Primeros pasos'],
    ['Animation Properties', 'Propiedades de animación'],
    ['Advanced Usage', 'Uso avanzado'],
    ['Community and Support', 'Comunidad y soporte'],
    [
      'Discover the fundamental concepts of Motion-Primitives. This section guides you through the installation process and provides an overview of how to integrate these components into your projects. Learn about the core functionalities and how to set up your first animation effectively.',
      'Descubre los conceptos fundamentales de Motion-Primitives. Esta sección te guía por la instalación y muestra cómo integrar estos componentes en tus proyectos. Aprende las funciones principales y cómo armar tu primera animación.',
    ],
    [
      'Explore the comprehensive range of animation properties available in Motion-Primitives. Understand how to manipulate timing, easing, and delays to create smooth, dynamic animations. This segment also covers the customization of animations to fit the flow and style of your web applications.',
      'Explora todas las propiedades de animación de Motion-Primitives. Entiende cómo manejar tiempos, curvas y retrasos para lograr animaciones fluidas y dinámicas, y cómo adaptarlas al estilo de tus aplicaciones web.',
    ],
    [
      'Dive deeper into advanced techniques and features of Motion-Primitives. Learn about chaining animations, creating complex sequences, and utilizing motion sensors for interactive animations. Gain insights on how to leverage these advanced features to enhance user experience and engagement.',
      'Profundiza en técnicas avanzadas de Motion-Primitives: encadenar animaciones, crear secuencias complejas y usar sensores de movimiento para animaciones interactivas que mejoren la experiencia de uso.',
    ],
    [
      'Engage with the Motion-Primitives community to gain additional support and insight. Find out how to participate in discussions, contribute to the project, and access a wealth of shared knowledge and resources. Learn about upcoming features, best practices, and how to get help with your specific use cases.',
      'Participa en la comunidad de Motion-Primitives para conseguir ayuda e ideas: únete a las conversaciones, contribuye al proyecto y aprovecha el conocimiento compartido, las próximas novedades y las buenas prácticas.',
    ],
  ],
  'animated-group': [['impressionist painting, uploaded to Cosmos', 'pintura impresionista, subida a Cosmos']],
  cursor: [['More <PlusIcon', 'Más <PlusIcon'], ['Olympic logo Paris 2024', 'Logo olímpico París 2024']],
  dialog: [
    ['Join the waitlist', 'Únete a la lista de espera'],
    ['Enter your email address to receive updates when we launch.', 'Deja tu correo para recibir novedades cuando lancemos.'],
    ['Enter your email', 'Escribe tu correo'],
    ['Join now', 'Unirme'],
    ['Email </label>', 'Correo\n          </label>'],
  ],
  disclosure: [['Show more', 'Ver más'], ['>hey<', '>¡hola!<'], ['component.', 'componente.']],
  dock: [['Change Log', 'Novedades']],
  'in-view': [['Craft beautiful animated components with Motion-Primitives.', 'Crea componentes animados preciosos con Motion-Primitives.'], ['Scroll down', 'Desplázate hacia abajo']],
  magnetic: [['Submit', 'Enviar']],
  'morphing-dialog': [
    ['Open dialog', 'Abrir diálogo'],
    [
      'A desk lamp designed by Edouard Wilfrid Buquet in 1925. It features a double-arm design and is made from nickel-plated brass, aluminium and varnished wood.',
      'Lámpara de escritorio diseñada por Edouard Wilfrid Buquet en 1925, con doble brazo y hecha de latón niquelado, aluminio y madera barnizada.',
    ],
    [
      'Little is known about the life of Édouard-Wilfrid Buquet. He was born in France in 1866, but the time and place of his death is unfortunately a mystery.',
      'Se sabe poco de la vida de Édouard-Wilfrid Buquet. Nació en Francia en 1866, pero el momento y el lugar de su muerte siguen siendo un misterio.',
    ],
    [
      'Research conducted in the 1970s revealed that he’d designed the “EB 27” double-arm desk lamp in 1925, handcrafting it from nickel-plated brass, aluminium and varnished wood.',
      'Investigaciones de los años setenta revelaron que diseñó en 1925 la lámpara de doble brazo “EB 27”, fabricada a mano en latón niquelado, aluminio y madera barnizada.',
    ],
  ],
  'morphing-popover': [
    ['Open popover', 'Abrir popover'],
    ['Set the dimensions for the layer.', 'Define las dimensiones de la capa.'],
    ['Max. width', 'Ancho máx.'],
    ['Max. height', 'Alto máx.'],
    ['Dimensions', 'Dimensiones'],
    ['>Width<', '>Ancho<'],
    ['>Height<', '>Alto<'],
  ],
  'progressive-blur': [['Oil on linen. 40cm by 30cm', 'Óleo sobre lino. 40 × 30 cm']],
  'spinning-text': [['pre-order • pre-order • pre-order • ', 'preventa • preventa • preventa • ']],
  'text-effect': [['Animate your ideas with motion-primitives', 'Anima tus ideas con motion-primitives']],
  'text-loop': [
    ['How can I assist you today?', '¿En qué te ayudo hoy?'],
    ['Generate a logo', 'Genera un logo'],
    ['Create a component', 'Crea un componente'],
    ['Draw a diagram', 'Dibuja un diagrama'],
  ],
  'text-scramble': [['Text Scramble', 'Texto revuelto']],
  'text-shimmer-wave': [['Generating code...', 'Generando código...']],
  'text-shimmer': [['Generating code...', 'Generando código...']],
  'toolbar-dynamic': [['Search notes', 'Buscar notas'], ['User profile', 'Perfil de usuario']],
  'toolbar-expandable': [
    ['Current Balance', 'Saldo actual'],
    ['View Transactions', 'Ver movimientos'],
    ['Edit Profile', 'Editar perfil'],
    ['Manage documents', 'Gestionar documentos'],
    ['You have 3 new messages.', 'Tienes 3 mensajes nuevos.'],
    ['View more', 'Ver más'],
  ],
  'transition-panel': [
    ['Refining Visual Harmony', 'Afinar la armonía visual'],
    ['Narrative and Expression', 'Narrativa y expresión'],
    ['Mastering Motion Tools', 'Dominar las herramientas de movimiento'],
    [
      'Explore the principles of motion aesthetics that enhance the visual appeal of interfaces. Learn to balance timing, easing, and the flow of motion to create seamless user experiences.',
      'Explora los principios estéticos del movimiento que hacen más atractivas las interfaces. Aprende a equilibrar tiempos, curvas y flujo para lograr experiencias sin fricción.',
    ],
    [
      'Delve into how motion can be used as an artistic tool to tell stories and evoke emotions, making digital interactions feel more human and expressive.',
      'Descubre cómo usar el movimiento como herramienta artística para contar historias y despertar emociones, haciendo las interacciones digitales más humanas y expresivas.',
    ],
    [
      'Gain proficiency in advanced techniques such as physics-based animations, 3D transformations, and complex sequencing to elevate your design skills and implementation.',
      'Domina técnicas avanzadas como animaciones basadas en física, transformaciones 3D y secuencias complejas para llevar tu diseño e implementación a otro nivel.',
    ],
  ],
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const looseRe = (en: string) => new RegExp(en.split(/\s+/).map(escapeRe).join('\\s+'), 'g')

type Lit = string | number | boolean
function literal(e: ts.Expression | undefined): Lit | undefined {
  if (!e) return undefined
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text
  if (ts.isNumericLiteral(e)) return Number(e.text)
  if (ts.isPrefixUnaryExpression(e) && e.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(e.operand)) return -Number(e.operand.text)
  if (e.kind === ts.SyntaxKind.TrueKeyword) return true
  if (e.kind === ts.SyntaxKind.FalseKeyword) return false
  return undefined
}

/** valores por defecto del componente exportado `name` (destructuring del primer parámetro) */
function componentDefaults(code: string, name: string): Map<string, Lit> {
  const sf = ts.createSourceFile('c.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const out = new Map<string, Lit>()
  const fromFn = (fn: ts.SignatureDeclarationBase) => {
    const p = fn.parameters[0]
    if (!p || !ts.isObjectBindingPattern(p.name)) return
    for (const el of p.name.elements) {
      const k = el.propertyName && ts.isIdentifier(el.propertyName) ? el.propertyName.text : ts.isIdentifier(el.name) ? el.name.text : null
      const v = literal(el.initializer)
      if (k && v !== undefined) out.set(k, v)
    }
  }
  sf.forEachChild(function visit(n) {
    if (ts.isFunctionDeclaration(n) && n.name?.text === name) fromFn(n)
    else if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === name && n.initializer) {
      let init: ts.Expression = n.initializer
      if (ts.isCallExpression(init) && init.arguments[0]) init = init.arguments[0]
      if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) fromFn(init)
    } else n.forEachChild(visit)
  })
  return out
}

export function polishMotionPrimitives(): { items: number; props: number; demos: number } {
  let items = 0
  let props = 0
  let demos = 0
  for (const name of readdirSync(LIB_DIR)) {
    const dir = join(LIB_DIR, name)
    const itemPath = join(dir, 'item.json')
    if (!existsSync(itemPath)) continue
    const item = JSON.parse(readFileSync(itemPath, 'utf8')) as ItemInput
    const main = readFileSync(join(dir, item.files[0]!), 'utf8')
    const defs = componentDefaults(main, item.exportName)
    const next: Record<string, PropField> = {}
    for (const [k, f] of Object.entries(item.props ?? {})) {
      if (CONTROLLED.has(k)) {
        props++
        continue
      }
      const field = { ...f } as PropField & { default?: unknown; label?: string }
      if (!field.label && LABELS[k]) field.label = LABELS[k]
      const d = defs.get(k)
      if (field.default === undefined && field.type !== 'slot' && d !== undefined) {
        if ((field.type === 'number' && typeof d === 'number') || (field.type === 'boolean' && typeof d === 'boolean') || ((field.type === 'text' || field.type === 'select') && typeof d === 'string')) field.default = d as never
      }
      if (field.type === 'boolean' && field.default === undefined) field.default = false as never
      if (JSON.stringify(field) !== JSON.stringify(f)) props++
      next[k] = field
    }
    let changed = JSON.stringify(next) !== JSON.stringify(item.props ?? {})
    item.props = next
    const pairs = DEMO_ES[name]
    if (pairs && item.demo && existsSync(join(dir, item.demo))) {
      const p = join(dir, item.demo)
      let code = readFileSync(p, 'utf8')
      const before = code
      for (const [en, es] of pairs) code = code.replace(looseRe(en), es)
      if (code !== before) {
        writeFileSync(p, code)
        demos++
        changed = true
      }
    }
    // lo que cambia se vuelve a probar en el smoke (fase B)
    if (changed) item.status = 'untested'
    writeFileSync(itemPath, JSON.stringify(item, null, 2) + '\n')
    items++
  }
  return { items, props, demos }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = polishMotionPrimitives()
  console.log(`motion-primitives: ${r.items} items revisados, ${r.props} props ajustadas, ${r.demos} demos traducidas`)
}
