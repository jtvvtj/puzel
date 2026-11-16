// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import CalendarWidget from "./calendar-widget";

const meta = {
  title: "Widget/Calendar Widget",
  component: CalendarWidget,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    initialSelectedDate: {
      control: { type: "number", min: 1, max: 30 },
      defaultValue: 1,
    },
    initialShowEvents: {
      control: { type: "boolean" },
      defaultValue: true,
    },
    eventsData: {
      control: { type: "object" },
      defaultValue: [
        { date: 3, title: "Revisión del proyecto", time: "10:00 - 11:00 AM" },
        { date: 5, title: "Reunión con cliente", time: "9:00 - 9:45 AM" },
        { date: 18, title: "Walk", time: "6:00 - 7:00 AM" },
      ],
    },
  },
} satisfies Meta<typeof CalendarWidget>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    initialSelectedDate: 1,
    initialShowEvents: true,
    eventsData: [
      { date: 3, title: "Revisión del proyecto", time: "10:00 - 11:00 AM" },
      { date: 3, title: "Conversación del proyecto", time: "11:00 - 12:00 AM" },
      { date: 5, title: "Reunión con cliente", time: "9:00 - 9:45 AM" },
      { date: 18, title: "Walk", time: "6:00 - 7:00 AM" },
    ],
    month: 3,
    year: 2023,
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
