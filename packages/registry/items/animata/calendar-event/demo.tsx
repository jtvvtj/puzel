// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import CalendarEvent from "./calendar-event";

const workdayEvents = [
  { title: "Crítica de diseño", time: "10:00 – 10:45", variant: "violet" as const },
  { title: "Almuerzo con Alex", time: "12:30 – 1:15", variant: "cyan" as const },
  { title: "Revisión de lanzamiento", time: "3:00 – 4:00", variant: "emerald" as const },
  { title: "Yoga", time: "6:30 – 7:30", variant: "amber" as const },
];

const meta = {
  title: "Widget/Calendar Event",
  component: CalendarEvent,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  args: {
    date: new Date(2026, 4, 30),
    events: workdayEvents,
  },
} satisfies Meta<typeof CalendarEvent>;

type Story = StoryObj<typeof meta>;

export const WorkdayGlance: Story = {
  name: "Resumen del día",
};

export const LightAfternoon: Story = {
  name: "Tarde tranquila",
  args: {
    events: [
      { title: "Bloque de foco", time: "2:00 – 4:00", variant: "violet" },
      { title: "1:1", time: "4:30 – 5:00", variant: "rose" },
    ],
  },
};

export const Primary = WorkdayGlance;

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
