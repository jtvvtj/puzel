// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import Faq from "./faq";

const faqData = [
  {
    id: 1,
    question: "¿A qué hora cierra internet?",
    answer: "Internet no cierra. Está disponible 24/7.",
    icon: "❤️",
    iconPosition: "right",
  },
  {
    id: 2,
    question: "¿Necesito una licencia para navegar por este sitio?",
    answer: "No, no necesitas una licencia para navegar por este sitio.",
  },
  {
    id: 3,
    question: "¿De qué sabor son las cookies?",
    answer: "Nuestras cookies son digitales, no comestibles. Sirven para que el sitio funcione.",
  },
  {
    id: 4,
    question: "¿Me puedo perder aquí?",
    answer: "Sí, pero tenemos política de devoluciones",
    icon: "⭐",
    iconPostion: "left",
  },
  {
    id: 5,
    question: "¿Y si hago clic en el botón equivocado?",
    answer: "Tranquilo, siempre puedes volver atrás o recargar la página.",
  },
];

const meta = {
  title: "Accordion/Faq",
  component: Faq,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof Faq>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    data: faqData,
  },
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
