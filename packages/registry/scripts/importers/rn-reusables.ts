/**
 * Importer de React Native Reusables (https://reactnativereusables.com · MIT, Founded Labs).
 *
 *   tsx scripts/importers/rn-reusables.ts
 *
 * Descubre los componentes de packages/registry/src/nativewind/components/ui del repo y escribe
 * item.json de los que tienen port StyleSheet en items/rn-reusables/<name>/ (ver rn-common.ts).
 * Los demás se listan como omitidos con su motivo.
 */
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS_DIR } from './shadcn-registry'
import { ghTree, writeRnItem, type RnMeta } from './rn-common'

const LIB = 'rn-reusables'
const REPO = 'founded-labs/react-native-reusables'
const SRC = 'packages/registry/src/nativewind/components/ui/'

const variantBtn = { type: 'select' as const, label: 'Variante', options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'], default: 'default' }

export const META: Record<string, RnMeta> = {
  text: {
    title: 'Text', exportName: 'Text', categories: ['misc'],
    description: 'Texto tipográfico con variantes (h1–h4, p, lead, muted, code…) y contexto de estilo heredable. Incluye los tokens de tema claro/oscuro.',
    files: ['text.tsx', 'theme.ts', 'rnw-env.d.ts'],
    props: { children: { type: 'text', label: 'Texto', default: 'Hola desde React Native' }, variant: { type: 'select', label: 'Variante', options: ['default', 'h1', 'h2', 'h3', 'h4', 'p', 'blockquote', 'code', 'lead', 'large', 'small', 'muted'], default: 'h3' } },
  },
  button: {
    title: 'Button', exportName: 'Button', categories: ['button'], description: 'Botón Pressable con 6 variantes y 4 tamaños, estados hover/press y deshabilitado.',
    props: { children: { type: 'text', label: 'Texto', default: 'Continuar' }, variant: variantBtn, size: { type: 'select', label: 'Tamaño', options: ['default', 'sm', 'lg', 'icon'], default: 'default' }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } },
  },
  badge: {
    title: 'Badge', exportName: 'Badge', categories: ['badge'], description: 'Etiqueta compacta para estados, conteos o categorías.',
    props: { children: { type: 'text', label: 'Texto', default: 'Nuevo' }, variant: { type: 'select', label: 'Variante', options: ['default', 'secondary', 'destructive', 'outline'], default: 'default' } },
  },
  card: { title: 'Card', exportName: 'Card', categories: ['card'], description: 'Contenedor con header, contenido y footer.', preview: { height: 380 } },
  avatar: {
    title: 'Avatar', exportName: 'Avatar', categories: ['avatar'], description: 'Avatar circular con imagen y fallback de iniciales.',
    props: { fallback: { type: 'text', label: 'Iniciales', default: 'CV' }, size: { type: 'number', label: 'Tamaño', default: 56, min: 24, max: 120 }, src: { type: 'text', label: 'URL de imagen', default: '' } },
  },
  input: {
    title: 'Input', exportName: 'Input', categories: ['input', 'form'], description: 'Campo de texto con anillo de foco y estado deshabilitado.',
    props: { placeholder: { type: 'text', label: 'Placeholder', default: 'tu@correo.cl' }, secureTextEntry: { type: 'boolean', label: 'Contraseña', default: false }, editable: { type: 'boolean', label: 'Editable', default: true } },
  },
  label: { title: 'Label', exportName: 'Label', categories: ['form'], description: 'Etiqueta para campos de formulario.', props: { children: { type: 'text', label: 'Texto', default: 'Correo electrónico' }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } } },
  textarea: { title: 'Textarea', exportName: 'Textarea', categories: ['input', 'form'], description: 'Campo de texto multilínea.', props: { placeholder: { type: 'text', label: 'Placeholder', default: 'Escribe tu mensaje…' }, numberOfLines: { type: 'number', label: 'Líneas', default: 4, min: 2, max: 12 } } },
  separator: { title: 'Separator', exportName: 'Separator', categories: ['layout'], description: 'Línea divisoria horizontal o vertical.', props: { orientation: { type: 'select', label: 'Orientación', options: ['horizontal', 'vertical'], default: 'horizontal' } } },
  progress: { title: 'Progress', exportName: 'Progress', categories: ['feedback'], description: 'Barra de progreso animada.', props: { value: { type: 'number', label: 'Valor', default: 60, min: 0, max: 100 }, color: { type: 'color', label: 'Color', default: '#171717' } } },
  switch: { title: 'Switch', exportName: 'Switch', categories: ['toggle'], description: 'Interruptor animado on/off.', props: { defaultChecked: { type: 'boolean', label: 'Activado', default: true }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } } },
  checkbox: { title: 'Checkbox', exportName: 'Checkbox', categories: ['toggle', 'form'], description: 'Casilla de verificación.', props: { defaultChecked: { type: 'boolean', label: 'Marcado', default: true }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } } },
  'radio-group': { title: 'Radio Group', exportName: 'RadioGroup', categories: ['form', 'input'], description: 'Grupo de opciones de selección única.' },
  skeleton: { title: 'Skeleton', exportName: 'Skeleton', categories: ['loader'], description: 'Placeholder pulsante mientras carga el contenido.', props: { width: { type: 'text', label: 'Ancho', default: '100%' }, height: { type: 'number', label: 'Alto', default: 16 }, radius: { type: 'number', label: 'Radio', default: 6 } } },
  alert: {
    title: 'Alert', exportName: 'Alert', categories: ['feedback'], description: 'Aviso con ícono, título y descripción.',
    props: { title: { type: 'text', label: 'Título', default: '¡Pedido confirmado!' }, description: { type: 'textarea', label: 'Descripción', default: 'Te avisaremos cuando salga a reparto.' }, variant: { type: 'select', label: 'Variante', options: ['default', 'destructive'], default: 'default' }, icon: { type: 'text', label: 'Ícono', default: '✓' } },
  },
  toggle: { title: 'Toggle', exportName: 'Toggle', categories: ['toggle'], description: 'Botón de dos estados.', props: { children: { type: 'text', label: 'Texto', default: 'B' }, variant: { type: 'select', label: 'Variante', options: ['default', 'outline'], default: 'outline' }, defaultPressed: { type: 'boolean', label: 'Presionado', default: true } } },
  'toggle-group': { title: 'Toggle Group', exportName: 'ToggleGroup', categories: ['toggle'], description: 'Grupo de toggles con selección única o múltiple.' },
  tabs: { title: 'Tabs', exportName: 'Tabs', categories: ['tabs'], description: 'Pestañas con lista y paneles de contenido.', preview: { height: 420 } },
  accordion: { title: 'Accordion', exportName: 'Accordion', categories: ['faq', 'list'], description: 'Secciones plegables (FAQ).', preview: { height: 340 } },
  collapsible: { title: 'Collapsible', exportName: 'Collapsible', categories: ['layout'], description: 'Contenido que se expande y contrae.' },
  'aspect-ratio': { title: 'Aspect Ratio', exportName: 'AspectRatio', categories: ['layout', 'media'], description: 'Contenedor con relación de aspecto fija.', props: { ratio: { type: 'number', label: 'Relación', default: 1.7778, step: 0.1 } } },
  dialog: { title: 'Dialog', exportName: 'Dialog', categories: ['dialog'], description: 'Diálogo modal sobre la pantalla (Modal de RN).', preview: { height: 420 } },
}

const SKIP_REASON: Record<string, string> = {
  'alert-dialog': 'requiere @rn-primitives/alert-dialog + portal (no instalado)',
  'context-menu': 'requiere @rn-primitives/context-menu (no instalado)',
  'dropdown-menu': 'requiere @rn-primitives/dropdown-menu + portal (no instalado)',
  'hover-card': 'requiere @rn-primitives/hover-card (no instalado)',
  menubar: 'requiere @rn-primitives/menubar (no instalado)',
  popover: 'requiere @rn-primitives/popover + portal (no instalado)',
  select: 'requiere @rn-primitives/select + portal (no instalado)',
  tooltip: 'requiere @rn-primitives/tooltip + portal (no instalado)',
  icon: 'wrapper de lucide-react-native + NativeWind (no instalado)',
  'native-only-animated-view': 'utilidad interna solo-nativa (reanimated)',
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const remote = ghTree(REPO)
    .filter((p) => p.startsWith(SRC) && p.endsWith('.tsx'))
    .map((p) => p.slice(SRC.length, -4))
  console.log(`${REPO}: ${remote.length} componentes en el repo`)
  let ok = 0
  for (const name of Object.keys(META)) {
    if (!remote.includes(name)) console.warn(`! ${name} no está en el repo (¿renombrado?)`)
    writeRnItem(LIB, name, META[name]!, {
      url: `https://reactnativereusables.com/docs/components/${name}`,
      repo: `https://github.com/${REPO}`,
      license: 'MIT',
      author: 'Founded Labs (React Native Reusables)',
    })
    ok++
  }
  const skipped = remote.filter((n) => !META[n])
  for (const n of skipped) console.log(`- ${n}: ${SKIP_REASON[n] ?? 'sin port'}`)
  console.log(`✔ ${ok} items escritos · ${skipped.length} omitidos`)
  if (!existsSync(join(ITEMS_DIR, LIB, 'library.json')))
    writeFileSync(
      join(ITEMS_DIR, LIB, 'library.json'),
      JSON.stringify(
        {
          library: LIB,
          title: 'React Native Reusables',
          url: 'https://reactnativereusables.com',
          repo: `https://github.com/${REPO}`,
          license: 'MIT',
          licenseKind: 'permissive',
          notes: 'Componentes estilo shadcn/ui para React Native. Portados a StyleSheet (sin NativeWind ni @rn-primitives) para correr bajo react-native-web.',
        },
        null,
        2,
      ) + '\n',
    )
}
