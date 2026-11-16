// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import CollabCard from "./collab-card";

const meta = {
  title: "Card/Collab Card",
  component: CollabCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    greeting: { control: "text" },
    eyebrow: { control: "text" },
    intro: { control: "text" },
    conjunction: { control: "text" },
    trailing: { control: "text" },
    liveLabel: { control: "text" },
    backgroundUrl: { control: "text" },
  },
} satisfies Meta<typeof CollabCard>;

type Story = StoryObj<typeof meta>;

/** Figma multiplayer — dashed frame, live presence, named cursor pills. */
export const Primary: Story = {
  args: {
    greeting: "¡hola!",
    eyebrow: "Ahora en multijugador",
    intro: "editing",
    conjunction: "&",
    trailing: "",
    liveLabel: "En vivo · 4 editando",
  },
  render: (args) => (
    <div className="w-full full-content">
      <CollabCard {...args} className="rounded-xl" />
    </div>
  ),
};

/** Bento slot — scales via container queries, not viewport breakpoints. */
export const InBentoGrid: Story = {
  render: () => (
    <div className="grid max-w-3xl grid-cols-3 gap-4">
      <div className="col-span-2">
        <CollabCard />
      </div>
      <div className="flex min-h-40 items-center text-pretty rounded-2xl border border-border bg-muted/50 p-5 text-sm leading-relaxed text-muted-foreground">
        Drop into a wide bento cell — frame, greeting, pills, and cursors track the card width via
        cqi.
      </div>
    </div>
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
