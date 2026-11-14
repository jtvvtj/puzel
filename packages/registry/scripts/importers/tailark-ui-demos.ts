/**
 * Extras para los componentes UI de cada kit de Tailark (button, card, input…): export principal, props
 * editables y un demo.tsx en español. Los archivos UI originales solo tienen exports nombrados, así que sin
 * esto el libro no tendría qué renderizar. Lo usa scripts/importers/tailark.ts.
 */
import type { PropField } from '../../src/schema'

export type UiExtras = { exportName: string; props: Record<string, PropField>; demo: string }

const imp = (kit: string, ui: string, names: string[]) => `import { ${names.join(', ')} } from '@reg/tailark/${kit}-${ui}/${ui}'`

const BUTTON_VARIANTS: Record<string, string[]> = {
  dusk: ['default', 'outline', 'secondary', 'ghost', 'link', 'destructive'],
  mist: ['default', 'neutral', 'outline', 'secondary', 'ghost', 'link', 'destructive'],
  veil: ['default', 'neutral', 'outline', 'secondary', 'ghost', 'link', 'destructive'],
}
const CARD_VARIANTS: Record<string, string[] | null> = { dusk: null, mist: ['default', 'soft', 'mixed'], veil: ['default', 'soft', 'mixed', 'outline'] }

export function uiExtras(kit: string, ui: string): UiExtras | null {
  switch (ui) {
    case 'button': {
      const variants = BUTTON_VARIANTS[kit] ?? ['default', 'outline']
      return {
        exportName: 'Button',
        props: {
          children: { type: 'text', label: 'Texto', default: 'Empezar gratis' },
          variant: { type: 'select', label: 'Variante', default: 'default', options: variants.map((v) => ({ label: v, value: v })) },
          size: { type: 'select', label: 'Tamaño', default: 'default', options: ['sm', 'default', 'lg'].map((v) => ({ label: v, value: v })) },
          disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
        },
        demo: `${imp(kit, ui, ['Button'])}

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 p-6">
${variants.map((v) => `      <Button variant="${v}">${v === 'default' ? 'Empezar gratis' : v === 'destructive' ? 'Eliminar' : v === 'link' ? 'Ver más' : v === 'outline' ? 'Ver demo' : v === 'ghost' ? 'Cancelar' : v === 'neutral' ? 'Contactar' : 'Guardar'}</Button>`).join('\n')}
    </div>
  )
}
`,
      }
    }
    case 'card': {
      const variants = CARD_VARIANTS[kit]
      return {
        exportName: 'Card',
        props: {
          children: { type: 'slot', label: 'Contenido' },
          ...(variants ? { variant: { type: 'select', label: 'Variante', default: 'default', options: variants.map((v) => ({ label: v, value: v })) } } : {}),
          className: { type: 'text', label: 'Clases', default: 'w-80 p-6' },
        },
        demo: `${imp(kit, ui, ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardContent', 'CardFooter'])}

export default function Demo() {
  return (
    <div className="flex flex-wrap justify-center gap-4 p-6">
${(variants ?? ['default'])
  .map(
    (v) => `      <Card${variants ? ` variant="${v}"` : ''} className="w-72">
        <CardHeader>
          <CardTitle>Plan ${v === 'default' ? 'Profesional' : v === 'soft' ? 'Equipo' : v === 'mixed' ? 'Empresa' : 'Inicial'}</CardTitle>
          <CardDescription>Todo lo que necesitas para lanzar tu producto.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Dominios ilimitados, analíticas en tiempo real y soporte prioritario.</p>
        </CardContent>
        <CardFooter>
          <span className="text-2xl font-semibold">19 €<span className="text-sm font-normal text-muted-foreground">/mes</span></span>
        </CardFooter>
      </Card>`,
  )
  .join('\n')}
    </div>
  )
}
`,
      }
    }
    case 'input':
      return {
        exportName: 'Input',
        props: {
          placeholder: { type: 'text', label: 'Placeholder', default: 'tu@correo.com' },
          type: { type: 'select', label: 'Tipo', default: 'email', options: ['text', 'email', 'password', 'number'].map((v) => ({ label: v, value: v })) },
          disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
        },
        demo: `${imp(kit, ui, ['Input'])}

export default function Demo() {
  return (
    <div className="grid w-full max-w-sm gap-3 p-6">
      <Input type="text" placeholder="Nombre completo" />
      <Input type="email" placeholder="tu@correo.com" />
      <Input type="password" placeholder="Contraseña" />
      <Input disabled placeholder="Campo deshabilitado" />
    </div>
  )
}
`,
      }
    case 'textarea':
      return {
        exportName: 'Textarea',
        props: {
          placeholder: { type: 'text', label: 'Placeholder', default: 'Cuéntanos sobre tu proyecto…' },
          rows: { type: 'number', label: 'Filas', default: 4, min: 2, max: 12, step: 1 },
          disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
        },
        demo: `${imp(kit, ui, ['Textarea'])}

export default function Demo() {
  return (
    <div className="w-full max-w-md p-6">
      <Textarea rows={5} placeholder="Cuéntanos sobre tu proyecto…" />
    </div>
  )
}
`,
      }
    case 'label':
      return {
        exportName: 'Label',
        props: { children: { type: 'text', label: 'Texto', default: 'Correo electrónico' } },
        demo: `${imp(kit, ui, ['Label'])}

export default function Demo() {
  return (
    <div className="flex items-center gap-2 p-6">
      <input id="terminos" type="checkbox" className="size-4" />
      <Label htmlFor="terminos">Acepto los términos y condiciones</Label>
    </div>
  )
}
`,
      }
    case 'logo':
      return {
        exportName: 'Logo',
        props: {
          uniColor: { type: 'boolean', label: 'Un solo color', default: false },
          className: { type: 'text', label: 'Clases', default: 'h-8 w-auto' },
        },
        demo: `${imp(kit, ui, ['Logo', 'LogoIcon'])}

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <Logo className="h-8 w-auto" />
      <Logo uniColor className="h-8 w-auto" />
      <LogoIcon className="size-10" />
    </div>
  )
}
`,
      }
    case 'kdb':
      return {
        exportName: 'Kbd',
        props: { children: { type: 'text', label: 'Tecla', default: '⌘K' } },
        demo: `${imp(kit, ui, ['Kbd', 'KbdGroup'])}

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-4 p-6 text-sm text-muted-foreground">
      <p>
        Pulsa <Kbd>⌘</Kbd> <Kbd>K</Kbd> para abrir la búsqueda
      </p>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>Shift</Kbd>
        <Kbd>P</Kbd>
      </KbdGroup>
    </div>
  )
}
`,
      }
    case 'avatar':
      return {
        exportName: 'Avatar',
        props: { className: { type: 'text', label: 'Clases', default: 'size-12' } },
        demo: `${imp(kit, ui, ['Avatar', 'AvatarImage', 'AvatarFallback'])}

const PEOPLE = [
  { name: 'Lucía Martín', src: 'https://i.pravatar.cc/120?img=47' },
  { name: 'Diego Romero', src: 'https://i.pravatar.cc/120?img=12' },
  { name: 'Sara Gil', src: '' },
]

export default function Demo() {
  return (
    <div className="flex items-center gap-4 p-6">
      {PEOPLE.map((p) => (
        <Avatar key={p.name} className="size-12">
          {p.src && <AvatarImage src={p.src} alt={p.name} />}
          <AvatarFallback>{p.name.split(' ').map((w) => w[0]).join('')}</AvatarFallback>
        </Avatar>
      ))}
    </div>
  )
}
`,
      }
    case 'accordion':
      return {
        exportName: 'Accordion',
        props: {},
        demo: `${imp(kit, ui, ['Accordion', 'AccordionItem', 'AccordionTrigger', 'AccordionContent'])}

const FAQ = [
  { q: '¿Puedo cancelar en cualquier momento?', a: 'Sí. Puedes cancelar tu suscripción desde el panel y no se te cobrará el siguiente periodo.' },
  { q: '¿Ofrecéis prueba gratuita?', a: 'Todos los planes incluyen 14 días de prueba sin tarjeta de crédito.' },
  { q: '¿Cómo funciona la facturación por equipos?', a: 'Pagas por asiento activo; añadir o quitar miembros se prorratea automáticamente.' },
]

export default function Demo() {
  return (
    <div className="w-full max-w-lg p-6">
      <Accordion type="single" collapsible defaultValue="0">
        {FAQ.map((f, i) => (
          <AccordionItem key={i} value={String(i)}>
            <AccordionTrigger>{f.q}</AccordionTrigger>
            <AccordionContent>{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
`,
      }
    case 'select':
      return {
        exportName: 'Select',
        props: {},
        demo: `${imp(kit, ui, ['Select', 'SelectContent', 'SelectGroup', 'SelectItem', 'SelectLabel', 'SelectTrigger', 'SelectValue'])}

export default function Demo() {
  return (
    <div className="p-6">
      <Select defaultValue="es">
        <SelectTrigger className="w-56">
          <SelectValue placeholder="Elige un idioma" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Idioma</SelectLabel>
            <SelectItem value="es">Español</SelectItem>
            <SelectItem value="en">Inglés</SelectItem>
            <SelectItem value="fr">Francés</SelectItem>
            <SelectItem value="pt">Portugués</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
`,
      }
    case 'separator':
      return {
        exportName: 'Separator',
        props: { orientation: { type: 'select', label: 'Orientación', default: 'horizontal', options: [{ label: 'horizontal', value: 'horizontal' }, { label: 'vertical', value: 'vertical' }] } },
        demo: `${imp(kit, ui, ['Separator'])}

export default function Demo() {
  return (
    <div className="w-full max-w-sm p-6 text-sm">
      <p className="font-medium">Tailark</p>
      <p className="text-muted-foreground">Bloques de marketing para shadcn/ui.</p>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4">
        <span>Blog</span>
        <Separator orientation="vertical" />
        <span>Documentación</span>
        <Separator orientation="vertical" />
        <span>Precios</span>
      </div>
    </div>
  )
}
`,
      }
    case 'toggle':
      return {
        exportName: 'Toggle',
        props: {
          children: { type: 'text', label: 'Texto', default: 'Negrita' },
          variant: { type: 'select', label: 'Variante', default: 'outline', options: [{ label: 'default', value: 'default' }, { label: 'outline', value: 'outline' }] },
        },
        demo: `import { Bold, Italic, Underline } from 'lucide-react'
${imp(kit, ui, ['Toggle'])}

export default function Demo() {
  return (
    <div className="flex gap-2 p-6">
      <Toggle aria-label="Negrita" defaultPressed><Bold /></Toggle>
      <Toggle variant="outline" aria-label="Cursiva"><Italic /></Toggle>
      <Toggle variant="outline" aria-label="Subrayado"><Underline /></Toggle>
    </div>
  )
}
`,
      }
    case 'toggle-group':
      return {
        exportName: 'ToggleGroup',
        props: {},
        demo: `import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react'
${imp(kit, ui, ['ToggleGroup', 'ToggleGroupItem'])}

export default function Demo() {
  return (
    <div className="p-6">
      <ToggleGroup type="single" defaultValue="left" variant="outline">
        <ToggleGroupItem value="left" aria-label="Alinear a la izquierda"><AlignLeft /></ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Centrar"><AlignCenter /></ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Alinear a la derecha"><AlignRight /></ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
`,
      }
    case 'hover-card':
      return {
        exportName: 'HoverCard',
        props: {},
        demo: `${imp(kit, ui, ['HoverCard', 'HoverCardTrigger', 'HoverCardContent'])}

export default function Demo() {
  return (
    <div className="p-10">
      <HoverCard openDelay={100}>
        <HoverCardTrigger asChild>
          <a href="#" className="text-sm font-medium underline underline-offset-4">@tailark</a>
        </HoverCardTrigger>
        <HoverCardContent className="w-72">
          <p className="text-sm font-semibold">Tailark</p>
          <p className="mt-1 text-sm text-muted-foreground">Bloques de marketing open source construidos con shadcn/ui y Tailwind CSS.</p>
        </HoverCardContent>
      </HoverCard>
    </div>
  )
}
`,
      }
    case 'field':
      return {
        exportName: 'Field',
        props: {},
        demo: `${imp(kit, ui, ['Field', 'FieldLabel', 'FieldDescription', 'FieldGroup', 'FieldSet', 'FieldLegend'])}

export default function Demo() {
  return (
    <form className="w-full max-w-sm p-6" onSubmit={(e) => e.preventDefault()}>
      <FieldSet>
        <FieldLegend>Datos de la cuenta</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
            <input id="nombre" className="h-9 rounded-md border bg-transparent px-3 text-sm" placeholder="Lucía Martín" />
            <FieldDescription>Así te verán los demás miembros del equipo.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="correo">Correo</FieldLabel>
            <input id="correo" type="email" className="h-9 rounded-md border bg-transparent px-3 text-sm" placeholder="lucia@empresa.com" />
          </Field>
        </FieldGroup>
      </FieldSet>
    </form>
  )
}
`,
      }
    case 'chart':
      return {
        exportName: 'ChartContainer',
        props: {},
        demo: `import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
${imp(kit, ui, ['ChartContainer', 'ChartTooltip', 'ChartTooltipContent', 'type ChartConfig'])}

const data = [
  { mes: 'Ene', visitas: 186, registros: 80 },
  { mes: 'Feb', visitas: 305, registros: 200 },
  { mes: 'Mar', visitas: 237, registros: 120 },
  { mes: 'Abr', visitas: 173, registros: 190 },
  { mes: 'May', visitas: 209, registros: 130 },
  { mes: 'Jun', visitas: 264, registros: 140 },
]
const config = {
  visitas: { label: 'Visitas', color: 'var(--color-primary, #6366f1)' },
  registros: { label: 'Registros', color: 'var(--color-muted-foreground, #a1a1aa)' },
} satisfies ChartConfig

export default function Demo() {
  return (
    <div className="w-full max-w-xl p-6">
      <ChartContainer config={config} className="h-64 w-full">
        <BarChart data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="mes" tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="visitas" fill="var(--color-visitas)" radius={4} />
          <Bar dataKey="registros" fill="var(--color-registros)" radius={4} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
`,
      }
    default:
      return null
  }
}
