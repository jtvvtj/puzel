// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import Animatedtimeline, { type TimelineEvent } from "./animatedtimeline";

const meta = {
  title: "Progress/Animatedtimeline",
  component: Animatedtimeline,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof Animatedtimeline>;

type Story = StoryObj<typeof meta>;

const events = [
  {
    id: "1",
    title: "Evento 1",
    description: "Este es el primer evento",
    date: "2021-01-01",
  },
  {
    id: "2",
    title: "Evento 2",
    description: "Este es el segundo evento",
    date: "2021-02-01",
  },
  {
    id: "3",
    title: "Evento 3",
    description: "Este es el tercer evento",
    date: "2021-03-01",
  },
];

const customEventRender = (event: TimelineEvent) => (
  <div>
    <h3 className="text-lg font-semibold">{event.title}</h3>
    <p>{event.description}</p>
    <span className="text-sm">{event.date}</span>
  </div>
);

const onEventClick = () => null;

export const Primary: Story = {
  args: {
    events: events,
    title: "Timeline",
    containerClassName: "",
    timelineStyles: {
      lineColor: "#d1d5db",
      activeLineColor: "#22c55e",
      dotColor: "#d1d5db",
      activeDotColor: "#22c55e",
      dotSize: "1.5rem",
      titleColor: "inherit",
      descriptionColor: "inherit",
      dateColor: "inherit",
    },
    customEventRender: customEventRender,
    onEventHover: () => null,
    onEventClick: onEventClick,
    initialActiveIndex: -1,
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
