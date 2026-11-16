// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import WaterTracker from "./water-tracker";

const meta = {
  title: "Widget/Water Tracker",
  component: WaterTracker,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof WaterTracker>;

type Story = StoryObj<typeof meta>;

export const MorningStart: Story = {
  name: "Arranque de la mañana",
  args: {
    dailyGoal: 2000,
    defaultIntake: 500,
    sipMl: 250,
  },
};

export const AfternoonCatchUp: Story = {
  name: "Puesta al día de la tarde",
  args: {
    dailyGoal: 2500,
    defaultIntake: 1400,
    sipMl: 300,
  },
};

/** Demo del libro: renderiza la historia «MorningStart» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = MorningStart as any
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
