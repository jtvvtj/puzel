/**
 * Importer de gluestack-ui (https://gluestack.io · MIT).
 *
 *   tsx scripts/importers/gluestack.ts
 *
 * gluestack-ui v2/v3 depende de @gluestack-ui/core + NativeWind (no instalados). Cada componente se
 * portó a mano a StyleSheet (items/gluestack/<name>/) y este script descubre la lista del repo y
 * escribe item.json de los portados (ver rn-common.ts). Los demás se listan como omitidos.
 */
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ITEMS_DIR } from './shadcn-registry'
import { ghTree, writeRnItem, type RnMeta } from './rn-common'

const LIB = 'gluestack'
const REPO = 'gluestack/gluestack-ui'

const action = (d = 'info') => ({ type: 'select' as const, label: 'Acción', options: ['error', 'warning', 'success', 'info', 'muted'], default: d })
const t = (label: string, d: string) => ({ type: 'text', label, default: d }) as const
const b = (label: string, d: boolean) => ({ type: 'boolean', label, default: d }) as const
const col = (label: string, d: string) => ({ type: 'color', label, default: d }) as const
const overlay = { height: 460, layout: 'fill' as const }

export const META: Record<string, RnMeta> = {
  box: { title: 'Box', exportName: 'Box', categories: ['layout'], files: ['box.tsx', 'tokens.ts'], description: 'Contenedor base con relleno, fondo y borde. Aloja los tokens (colores claro/oscuro, radios, tipografía) de la librería.', props: { children: { type: 'slot', label: 'Contenido' }, padding: { type: 'number', label: 'Relleno', default: 16, min: 0, max: 64 }, background: { type: 'select', label: 'Fondo', options: ['none', 'card', 'muted', 'primary'], default: 'muted' }, bordered: b('Borde', true) } },
  text: { title: 'Text', exportName: 'Text', categories: ['misc'], description: 'Texto con escala 2xs–6xl y modificadores bold, italic, underline, tachado y resaltado.', props: { children: t('Texto', 'El diseño es cómo funciona.'), size: { type: 'select', label: 'Tamaño', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'], default: 'lg' }, bold: b('Negrita', false), italic: b('Cursiva', false), highlight: b('Resaltado', false) } },
  heading: { title: 'Heading', exportName: 'Heading', categories: ['misc'], description: 'Títulos de 5xl a xs.', props: { children: t('Texto', 'Bienvenido de vuelta'), size: { type: 'select', label: 'Tamaño', options: ['5xl', '4xl', '3xl', '2xl', 'xl', 'lg', 'md', 'sm', 'xs'], default: '2xl' }, color: col('Color', '') } },
  button: { title: 'Button', exportName: 'Button', categories: ['button'], description: 'Botón compuesto (Button, ButtonText, ButtonIcon, ButtonSpinner, ButtonGroup) con 6 variantes y 4 tamaños.', props: { children: t('Texto', 'Continuar'), variant: { type: 'select', label: 'Variante', options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'], default: 'default' }, size: { type: 'select', label: 'Tamaño', options: ['sm', 'default', 'lg'], default: 'lg' }, color: col('Color', '#4f46e5'), isDisabled: b('Deshabilitado', false) } },
  card: { title: 'Card', exportName: 'Card', categories: ['card'], description: 'Tarjeta con variantes elevated / outline / ghost / filled.', props: { children: { type: 'slot', label: 'Contenido' }, variant: { type: 'select', label: 'Variante', options: ['elevated', 'outline', 'ghost', 'filled'], default: 'elevated' }, size: { type: 'select', label: 'Tamaño', options: ['sm', 'md', 'lg'], default: 'md' } }, preview: { height: 380 } },
  center: { title: 'Center', exportName: 'Center', categories: ['layout'], description: 'Centra su contenido horizontal y verticalmente.', props: { children: { type: 'slot', label: 'Contenido' }, height: { type: 'number', label: 'Alto', default: 160 } } },
  hstack: { title: 'HStack', exportName: 'HStack', categories: ['layout'], description: 'Fila con espaciado consistente (space xs–4xl).', props: { children: { type: 'slot', label: 'Contenido' }, space: { type: 'select', label: 'Espacio', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'], default: 'md' }, wrap: b('Envolver', false) } },
  vstack: { title: 'VStack', exportName: 'VStack', categories: ['layout'], description: 'Columna con espaciado consistente (space xs–4xl).', props: { children: { type: 'slot', label: 'Contenido' }, space: { type: 'select', label: 'Espacio', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'], default: 'md' } } },
  grid: { title: 'Grid', exportName: 'Grid', categories: ['layout'], description: 'Rejilla de N columnas con GridItem que ocupa varias columnas.', props: { children: { type: 'slot', label: 'Contenido' }, columns: { type: 'number', label: 'Columnas', default: 2, min: 1, max: 6 }, gap: { type: 'number', label: 'Espacio', default: 12, min: 0, max: 40 } }, preview: { height: 380 } },
  divider: { title: 'Divider', exportName: 'Divider', categories: ['layout'], description: 'Línea divisoria horizontal o vertical.', props: { orientation: { type: 'select', label: 'Orientación', options: ['horizontal', 'vertical'], default: 'horizontal' }, thickness: { type: 'number', label: 'Grosor', default: 1, min: 1, max: 8 } } },
  alert: { title: 'Alert', exportName: 'Alert', categories: ['feedback'], description: 'Aviso con acción semántica (error, warning, success, info, muted) y variantes solid / outline.', props: { title: t('Título', 'Tu pago fue recibido'), description: { type: 'textarea', label: 'Descripción', default: 'Te enviamos el comprobante a tu correo.' }, action: action('success'), variant: { type: 'select', label: 'Variante', options: ['solid', 'outline'], default: 'solid' } } },
  badge: { title: 'Badge', exportName: 'Badge', categories: ['badge'], description: 'Etiqueta con acción semántica, variantes solid / outline y tamaños.', props: { children: t('Texto', 'Nuevo'), action: action('success'), variant: { type: 'select', label: 'Variante', options: ['solid', 'outline'], default: 'solid' }, size: { type: 'select', label: 'Tamaño', options: ['sm', 'md', 'lg'], default: 'md' } } },
  avatar: { title: 'Avatar', exportName: 'Avatar', categories: ['avatar'], description: 'Avatar con imagen, iniciales automáticas, indicador en línea y grupo superpuesto.', props: { name: t('Nombre', 'Lucía Pérez'), size: { type: 'select', label: 'Tamaño', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'], default: 'lg' }, color: col('Color', '#4f46e5'), online: b('En línea', true) } },
  input: { title: 'Input', exportName: 'Input', categories: ['input', 'form'], description: 'Campo compuesto (Input, InputField, InputSlot, InputIcon) con variantes outline / underlined / rounded.', props: { placeholder: t('Placeholder', 'Buscar productos…'), variant: { type: 'select', label: 'Variante', options: ['outline', 'underlined', 'rounded'], default: 'outline' }, size: { type: 'select', label: 'Tamaño', options: ['sm', 'md', 'lg', 'xl'], default: 'lg' }, isInvalid: b('Inválido', false), isDisabled: b('Deshabilitado', false) } },
  textarea: { title: 'Textarea', exportName: 'Textarea', categories: ['input', 'form'], description: 'Campo de texto multilínea con estados inválido y deshabilitado.', props: { placeholder: t('Placeholder', 'Cuéntanos tu experiencia…'), numberOfLines: { type: 'number', label: 'Líneas', default: 4, min: 2, max: 12 }, isInvalid: b('Inválido', false) } },
  'form-control': { title: 'Form Control', exportName: 'FormControl', categories: ['form', 'input'], description: 'Etiqueta + campo + ayuda + error, con asterisco de requerido.', props: { label: t('Etiqueta', 'Correo electrónico'), placeholder: t('Placeholder', 'tu@correo.com'), helperText: t('Ayuda', 'Te enviaremos la confirmación a este correo.'), errorText: t('Error', 'Ingresa un correo válido.'), isRequired: b('Requerido', true), isInvalid: b('Inválido', false) }, preview: { height: 380 } },
  select: { title: 'Select', exportName: 'Select', categories: ['input', 'form', 'menu'], description: 'Selector con lista desplegable de opciones y marca de selección.', props: { placeholder: t('Placeholder', 'Selecciona un país'), defaultValue: t('Valor inicial', 'co'), defaultOpen: b('Abierto', true), variant: { type: 'select', label: 'Variante', options: ['outline', 'underlined', 'rounded'], default: 'outline' } }, preview: { height: 380 } },
  checkbox: { title: 'Checkbox', exportName: 'Checkbox', categories: ['toggle', 'form'], description: 'Casilla con etiqueta, grupo, estados inválido y deshabilitado.', props: { label: t('Etiqueta', 'Acepto los términos y condiciones'), defaultIsChecked: b('Marcado', true), isInvalid: b('Inválido', false), color: col('Color', '#4f46e5') } },
  radio: { title: 'Radio', exportName: 'RadioGroup', categories: ['form', 'input'], description: 'Grupo de opciones de selección única (RadioGroup + Radio).', preview: { height: 340 } },
  switch: { title: 'Switch', exportName: 'Switch', categories: ['toggle'], description: 'Interruptor animado con tamaños y color de pista.', props: { defaultValue: b('Activado', true), size: { type: 'select', label: 'Tamaño', options: ['sm', 'md', 'lg'], default: 'md' }, trackColor: col('Color', '#16a34a'), isDisabled: b('Deshabilitado', false) } },
  slider: { title: 'Slider', exportName: 'Slider', categories: ['input', 'form'], description: 'Control deslizante con arrastre y pasos.', props: { defaultValue: { type: 'number', label: 'Valor', default: 40, min: 0, max: 100 }, step: { type: 'number', label: 'Paso', default: 1, min: 1, max: 25 }, color: col('Color', '#4f46e5'), size: { type: 'select', label: 'Tamaño', options: ['sm', 'md', 'lg'], default: 'md' } } },
  progress: { title: 'Progress', exportName: 'Progress', categories: ['feedback'], description: 'Barra de progreso con tamaños y color.', props: { value: { type: 'number', label: 'Valor', default: 64, min: 0, max: 100 }, size: { type: 'select', label: 'Tamaño', options: ['xs', 'sm', 'md', 'lg', 'xl'], default: 'md' }, color: col('Color', '#4f46e5') } },
  spinner: { title: 'Spinner', exportName: 'Spinner', categories: ['loader'], description: 'Indicador de carga (ActivityIndicator) con etiqueta opcional.', props: { size: { type: 'select', label: 'Tamaño', options: ['small', 'large'], default: 'large' }, color: col('Color', '#4f46e5'), label: t('Etiqueta', 'Cargando…') } },
  skeleton: { title: 'Skeleton', exportName: 'Skeleton', categories: ['loader'], description: 'Placeholder pulsante (rounded / sharp / circular) y SkeletonText.', props: { variant: { type: 'select', label: 'Variante', options: ['rounded', 'sharp', 'circular'], default: 'rounded' }, width: t('Ancho', '100%'), height: { type: 'number', label: 'Alto', default: 80 } } },
  accordion: { title: 'Accordion', exportName: 'Accordion', categories: ['faq', 'list'], description: 'Secciones plegables single / multiple, variantes filled / unfilled.', props: { type: { type: 'select', label: 'Tipo', options: ['single', 'multiple'], default: 'single' }, variant: { type: 'select', label: 'Variante', options: ['filled', 'unfilled'], default: 'filled' }, isCollapsible: b('Colapsable', true) }, preview: { height: 380 } },
  tabs: { title: 'Tabs', exportName: 'Tabs', categories: ['tabs'], description: 'Pestañas con variantes pill / underlined y contenido por pestaña.', props: { variant: { type: 'select', label: 'Variante', options: ['pill', 'underlined'], default: 'pill' } }, preview: { height: 340 } },
  table: { title: 'Table', exportName: 'Table', categories: ['table'], description: 'Tabla con encabezado, filas alternadas, alineación por columna y pie.', props: { striped: b('Filas alternadas', true) }, preview: { height: 340 } },
  link: { title: 'Link', exportName: 'Link', categories: ['navigation'], description: 'Enlace con subrayado al pasar el cursor e indicador externo.', props: { children: t('Texto', 'Ver términos y condiciones'), href: t('URL', '#'), isExternal: b('Externo', false), color: col('Color', '#2563eb') } },
  image: { title: 'Image', exportName: 'Image', categories: ['media'], description: 'Imagen con tamaños, esquinas redondeadas, relación de aspecto y respaldo si falla.', props: { src: t('URL', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=640&q=70'), alt: t('Texto alternativo', 'Plato de comida'), size: { type: 'select', label: 'Tamaño', options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'], default: 'xl' }, rounded: { type: 'select', label: 'Esquinas', options: ['none', 'sm', 'md', 'lg', 'xl', '2xl', 'full'], default: 'xl' }, aspectRatio: { type: 'number', label: 'Relación', default: 1, step: 0.1, min: 0.3, max: 3 } }, preview: { height: 340 } },
  fab: { title: 'Fab', exportName: 'Fab', categories: ['button'], description: 'Botón de acción flotante con ícono, etiqueta y posición en esquinas.', props: { label: t('Etiqueta', 'Nueva tarea'), icon: t('Ícono', '+'), size: { type: 'select', label: 'Tamaño', options: ['sm', 'md', 'lg'], default: 'md' }, color: col('Color', '#4f46e5') }, preview: { height: 340 } },
  tooltip: { title: 'Tooltip', exportName: 'Tooltip', categories: ['feedback'], description: 'Globo de ayuda al pasar el cursor o mantener presionado.', props: { content: t('Contenido', 'Guardar cambios (Ctrl + S)'), placement: { type: 'select', label: 'Ubicación', options: ['top', 'bottom'], default: 'top' }, defaultOpen: b('Abierto', true) }, preview: { height: 260 } },
  toast: { title: 'Toast', exportName: 'Toast', categories: ['feedback'], description: 'Notificación con acción semántica, variantes solid / outline y cierre.', props: { title: t('Título', 'Pedido confirmado'), description: { type: 'textarea', label: 'Descripción', default: 'Tu pedido #4821 llegará mañana entre 9:00 y 12:00.' }, action: action('success'), variant: { type: 'select', label: 'Variante', options: ['solid', 'outline'], default: 'outline' } }, preview: { height: 400 } },
  modal: { title: 'Modal', exportName: 'Modal', categories: ['dialog'], description: 'Modal con fondo oscurecido, encabezado, cuerpo, pie y botón de cierre.', preview: overlay },
  'alert-dialog': { title: 'Alert Dialog', exportName: 'AlertDialog', categories: ['dialog'], description: 'Diálogo de confirmación con ícono, título, descripción y acciones.', props: { title: t('Título', '¿Eliminar esta publicación?'), description: { type: 'textarea', label: 'Descripción', default: 'La publicación se borrará de forma permanente y no podrás recuperarla.' }, confirmText: t('Confirmar', 'Eliminar'), cancelText: t('Cancelar', 'Cancelar'), destructive: b('Destructiva', true) }, preview: overlay },
  actionsheet: { title: 'Actionsheet', exportName: 'Actionsheet', categories: ['dialog', 'menu'], description: 'Hoja inferior con indicador de arrastre y lista de acciones.', props: { title: t('Título', 'Opciones') }, preview: { height: 480, layout: 'fill' } },
}

const SKIP_REASON: Record<string, string> = {
  menu: 'requiere @gluestack-ui/core (overlay/popover) + NativeWind',
  popover: 'requiere @gluestack-ui/core (overlay) + NativeWind',
  drawer: 'requiere @gluestack-ui/core + reanimated',
  'bottomsheet': 'requiere @gorhom/bottom-sheet + reanimated (no instalados)',
  icon: 'wrapper de lucide-react-native + react-native-svg (no instalados)',
  pressable: 'equivale al Pressable de react-native-web',
  'safe-area-view': 'solo-nativo',
  'scroll-view': 'equivale a ScrollView de react-native-web',
  'gluestack-ui-provider': 'provider de NativeWind (reemplazado por box/tokens.ts)',
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let remote: string[] = []
  try {
    remote = [...new Set(ghTree(REPO).filter((p) => /src\/components\/ui\/[a-z-]+\/index\.tsx$/.test(p)).map((p) => p.split('/').at(-2)!))]
    console.log(`${REPO}: ${remote.length} componentes en el repo`)
  } catch (e) {
    console.warn('No se pudo listar el repo (gh api):', (e as Error).message)
  }
  let ok = 0
  for (const name of Object.keys(META)) {
    writeRnItem(LIB, name, META[name]!, {
      url: `https://gluestack.io/ui/docs/components/${name}`,
      repo: `https://github.com/${REPO}`,
      license: 'MIT',
      author: 'gluestack-ui',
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
          title: 'gluestack-ui',
          url: 'https://gluestack.io',
          repo: `https://github.com/${REPO}`,
          license: 'MIT',
          licenseKind: 'permissive',
          notes: 'Componentes universales (React Native + web) de gluestack-ui. Portados a StyleSheet (sin NativeWind ni @gluestack-ui/core) para correr bajo react-native-web.',
        },
        null,
        2,
      ) + '\n',
    )
}
