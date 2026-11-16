// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { Airplay, BarChart, Cloud, Earth, GitCommit, GitGraph, Heart, Map } from "lucide-react";
import Marquee from "./marquee";
import { cn } from "@reg/lib/utils";

const meta = {
  title: "Container/Marquee",
  component: Marquee,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof Marquee>;

type Story = StoryObj<typeof meta>;

const Content = () => {
  return (
    <>
      {[
        {
          icons: [BarChart, GitGraph],
          content: "¿Cuál es el precio de la acción de Tesla?",
        },
        {
          icons: [Airplay],
          content: "Reproduce el siguiente episodio de The Office",
        },
        {
          icons: [Map, Earth],
          content: "Muéstrame la cafetería más cercana",
        },
        {
          icons: [Cloud],
          content: "¿Qué tiempo hace en Katmandú?",
        },
        {
          icons: [Heart, GitCommit],
          content: "Recuérdame llamar a mamá",
        },
      ].map((item) => (
        <div
          className="flex h-40 w-60 flex-1 flex-col justify-between rounded-md border bg-gray-100 p-4"
          key={`item-${item.content}`}
        >
          <div className="flex flex-row gap-2">
            {item.icons.map((Icon, index) => (
              <Icon key={`icon-${index}`} size={24} />
            ))}
          </div>
          <div className="text-gray-900">{item.content}</div>
        </div>
      ))}
    </>
  );
};

export const Primary: Story = {
  args: {
    vertical: false,
    repeat: 5,
    reverse: false,
    pauseOnHover: true,
    applyMask: true,
  },

  render: (args) => (
    <div className="full-content relative flex h-full max-h-96 min-h-72 w-full min-w-72 items-center justify-center overflow-hidden rounded bg-background">
      <Marquee {...args}>
        <Content />
      </Marquee>
    </div>
  ),
};

export const Vertical: Story = {
  args: { vertical: true },
  render: (args) => (
    <div className="full-content relative flex h-full max-h-96 min-h-72 w-full min-w-72 items-center justify-center overflow-hidden rounded-md bg-background">
      <Marquee className="items-center" {...args}>
        <Content />
      </Marquee>
    </div>
  ),
};

export const Multiple: Story = {
  args: {},
  render: (args) => (
    <div
      className={cn(
        "full-content relative flex h-full max-h-96 min-h-72 w-full min-w-72 items-center justify-center overflow-hidden rounded-md bg-background",
        {
          "flex-row": args.vertical,
          "flex-col": !args.vertical,
        },
      )}
    >
      <Marquee {...args}>
        <Content />
      </Marquee>
      <Marquee {...args} reverse={!args.reverse}>
        <Content />
      </Marquee>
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
