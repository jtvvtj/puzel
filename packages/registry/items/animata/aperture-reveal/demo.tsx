// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import ApertureReveal from "./aperture-reveal";

type SceneProps = {
  lead: string;
  trail: string;
  src: string;
  alt: string;
  text: string;
  action?: { label: string; href: string };
  hint?: string;
  viewportHeight?: number;
  length?: number;
};

const ridge: SceneProps = {
  lead: "Leave early,",
  trail: "arrive at first light",
  src: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=80",
  alt: "Montañas nevadas sobre un valle boscoso y un río trenzado",
  text: "El sendero de la cresta abre dos horas antes del amanecer. Sal con un guía, llega al mirador cuando el valle se llena de luz y baja antes del calor.",
  action: { label: "Planear la subida", href: "#plan" },
  hint: "Scroll",
  viewportHeight: 640,
};

function Scene({ lead, trail, src, alt, text, action, hint, viewportHeight, length }: SceneProps) {
  return (
    <ApertureReveal viewportHeight={viewportHeight} length={length}>
      <ApertureReveal.Media>
        <img src={src} alt={alt} decoding="async" />
      </ApertureReveal.Media>
      <ApertureReveal.Headline>
        <ApertureReveal.Lead>{lead}</ApertureReveal.Lead>
        <ApertureReveal.Opening />
        <ApertureReveal.Trail>{trail}</ApertureReveal.Trail>
      </ApertureReveal.Headline>
      <ApertureReveal.Caption>
        <ApertureReveal.Text>{text}</ApertureReveal.Text>
        {action ? (
          <ApertureReveal.Action>
            <a href={action.href}>{action.label}</a>
          </ApertureReveal.Action>
        ) : null}
      </ApertureReveal.Caption>
      {hint ? <ApertureReveal.Hint>{hint}</ApertureReveal.Hint> : null}
    </ApertureReveal>
  );
}

const meta = {
  title: "Scroll/Aperture Reveal",
  component: Scene,
  parameters: { layout: "centered" },
  args: ridge,
  decorators: [
    (Story) => (
      <div style={{ width: "min(1040px, calc(100vw - 32px))" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Scene>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Interior: Story = {
  args: {
    lead: "Rooms that",
    trail: "keep the afternoon",
    src: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=2400&q=80",
    alt: "Sala con un sofá gris, una lámpara de arco de latón y una ventana alargada bajo el techo",
    text: "Planificamos según dónde cae el sol a las cuatro. Paredes, ventanas y muebles siguen a la luz, no al revés.",
    action: { label: "Ver el estudio", href: "#studio" },
  },
};

export const LongContent: Story = {
  args: {
    lead: "Cada temporada del calendario de guías",
    trail: "starts with one early morning on the ridge",
    text: "De abril a octubre, el sendero de la cresta abre dos horas antes del amanecer. Sal con un guía que lo ha recorrido cientos de veces, llega al mirador cuando el valle se llena de luz, desayuna en el refugio y vuelve al inicio antes del calor de la tarde. Los grupos son pequeños y cada ruta tiene una alternativa más corta si cambia el clima.",
  },
};

export const NoAction: Story = {
  args: { action: undefined, hint: undefined },
};

/** Demo del libro: renderiza la historia «Primary» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = Primary as any
  const args = { ...(m.args ?? {}), ...(s.args ?? {}) }
  const Comp = m.component
  let render = () => (typeof s === 'function' ? s(args, { args }) : s.render ? s.render(args, { args }) : <Comp {...args} />)
  for (const d of [...(s.decorators ?? []), ...(m.decorators ?? [])]) {
    const inner = render
    const Story = () => inner()
    render = () => d(Story, { args })
  }
  return <>{render()}</>
}
