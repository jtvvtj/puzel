// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import RollText from "./roll-text";

const meta = {
  title: "Text/Roll Text",
  component: RollText,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    stagger: {
      control: "select",
      options: ["none", "word", "character"],
    },
  },
} satisfies Meta<typeof RollText>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Miembro del equipo",
    stagger: "character",
    staggerMs: 32,
    durationMs: 250,
    className: "font-(family-name:--font-display) text-4xl tracking-tight text-foreground",
  },
};

export const InCardLink: Story = {
  args: {
    text: "Texto que rueda",
    stagger: "character",
    staggerMs: 45,
  },
  render: (args) => (
    <a
      href="/docs"
      data-roll-group
      className="group/roll block max-w-xs rounded-xl p-5 ring-1 ring-foreground/10 transition-colors hover:bg-foreground/[0.02]"
    >
      <RollText
        {...args}
        groupHover
        className="pointer-events-none font-(family-name:--font-display) text-2xl text-foreground"
      />
      <p className="mt-2 text-sm text-muted-foreground">
        Hover the card — animation plays through even if the pointer leaves, stays revealed, and
        replays on re-hover.
      </p>
    </a>
  ),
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
