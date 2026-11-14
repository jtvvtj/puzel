// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { Package, Sparkles, Zap } from "lucide-react";
import AnnouncementRibbon from "./announcement-ribbon";

const meta = {
  title: "Container/Announcement Ribbon",
  component: AnnouncementRibbon,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  argTypes: {
    badge: { control: "text" },
    ctaText: { control: "text" },
    repeat: { control: { type: "number", min: 2, max: 8 } },
    pauseOnHover: { control: "boolean" },
  },
} satisfies Meta<typeof AnnouncementRibbon>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    pauseOnHover: true,
  },
};

export const NoControls: Story = {
  args: {
    badge: null,
    ctaText: null,
    pauseOnHover: true,
  },
};

export const CustomMessage: Story = {
  args: {
    badge: "V2",
    ctaText: "Leer la documentación",
    message: (
      <span className="flex items-center gap-2 whitespace-nowrap">
        <Zap className="h-3 w-3 shrink-0 text-black/75" aria-hidden />
        <span className="text-black/75">
          Animata <strong className="font-medium">2.0</strong> is here — faster animations, smaller
          bundles, zero config
        </span>
      </span>
    ),
    pauseOnHover: true,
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
