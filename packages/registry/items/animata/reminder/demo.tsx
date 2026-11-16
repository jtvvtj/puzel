// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import Reminder from "./reminder";

const meta = {
  title: "Widget/Reminder",
  component: Reminder,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof Reminder>;

type Story = StoryObj<typeof meta>;

export const StandupIn30: Story = {
  name: "Standup en 30",
  args: {
    title: "Today",
    buckets: [
      { label: "Work", count: 2, className: "bg-violet-200 dark:bg-violet-500/35" },
      { label: "Personal", count: 1, className: "bg-emerald-200 dark:bg-emerald-500/35" },
    ],
    nextLabel: "Standup de ingeniería en 30 min",
  },
};

export const WeekendErrands: Story = {
  name: "Pendientes del fin de semana",
  args: {
    title: "Saturday",
    buckets: [
      { label: "Home", count: 4, className: "bg-emerald-200 dark:bg-emerald-500/35" },
      { label: "Shop", count: 2, className: "bg-amber-200 dark:bg-amber-500/35" },
    ],
    nextLabel: "Recoger el súper a las 2:00 PM",
  },
};

/** Demo del libro: renderiza la historia «StandupIn30» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = StandupIn30 as any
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
