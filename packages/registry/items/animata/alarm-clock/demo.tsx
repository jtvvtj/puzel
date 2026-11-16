// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import AlarmClock from "./alarm-clock";

const meta = {
  title: "Widget/Alarm Clock",
  component: AlarmClock,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof AlarmClock>;

type Story = StoryObj<typeof meta>;

export const WeekdayRoutine: Story = {
  name: "Rutina entre semana",
  args: {
    alarms: [
      { id: "weekday", time: "6:45 AM", schedule: "Weekdays" },
      { id: "gym", time: "7:15 AM", schedule: "Lun, Mié, Vie" },
    ],
    defaultEnabledIds: ["weekday"],
  },
};

export const WeekendSleepIn: Story = {
  name: "Dormir hasta tarde el fin de semana",
  args: {
    alarms: [{ id: "weekend", time: "9:30 AM", schedule: "Sáb y Dom" }],
    defaultEnabledIds: [],
  },
};

/** Demo del libro: renderiza la historia «WeekdayRoutine» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = WeekdayRoutine as any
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
