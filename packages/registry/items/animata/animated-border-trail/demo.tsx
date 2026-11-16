// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import AnimatedBorderTrail from "./animated-border-trail";

const meta = {
  title: "Container/Animated Border Trail",
  component: AnimatedBorderTrail,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    children: {
      table: {
        disable: true,
      },
    },
    trailSize: {
      control: { type: "select" },
      options: ["sm", "md", "lg"],
    },
  },
} satisfies Meta<typeof AnimatedBorderTrail>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    duration: "10s",
    trailColor: "purple",
    trailSize: "sm",
    children: (
      <div className="max-w-sm text-balance p-4 text-center font-medium text-zinc-600">
        No longer wasting hours 🕕 looking for the inspiration or trying to write everything from
        scratch 📝.
      </div>
    ),
  },
};

export const Button: Story = {
  render: (args) => (
    <div className="flex items-center justify-center bg-zinc-900 p-12">
      <AnimatedBorderTrail {...args} />
    </div>
  ),
  args: {
    className: "rounded-full bg-zinc-600 hover:bg-zinc-500",
    contentClassName: "rounded-full bg-zinc-800",
    trailColor: "white",
    children: (
      <button className="rounded-full px-3 py-1 text-sm text-white">Learn more &rarr;</button>
    ),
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
