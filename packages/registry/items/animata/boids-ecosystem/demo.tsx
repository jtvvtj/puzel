// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import BoidsEcosystem from "./boids-ecosystem";

const meta = {
  title: "Background/Boids Ecosystem",
  component: BoidsEcosystem,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    count: { control: { type: "number", min: 20, max: 400, step: 10 } },
    cursorRadius: { control: { type: "number", min: 20, max: 260, step: 10 } },
    background: { control: { type: "color" } },
  },
} satisfies Meta<typeof BoidsEcosystem>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    count: 140,
    cursorRadius: 110,
    background: "#0b0b12",
    palette: ["#f5f5f4", "#fde68a", "#93c5fd", "#fca5a5"],
  },
  render: (args) => (
    <div className="w-full h-96 full-content">
      <BoidsEcosystem {...args}>
        <h3 className="text-center pointer-events-none text-xl font-semibold tracking-tight text-white/90">
          Move your cursor — watch the flock part.
        </h3>
      </BoidsEcosystem>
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
