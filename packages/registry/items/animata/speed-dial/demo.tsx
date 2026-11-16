// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { Copy, Edit, Share2, Trash } from "lucide-react";
import SpeedDial from "./speed-dial";

const meta = {
  title: "Fabs/Speed Dial",
  component: SpeedDial,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    direction: {
      control: { type: "select" },
      options: ["up", "down", "left", "right"],
    },
  },
} satisfies Meta<typeof SpeedDial>;

type Story = StoryObj<typeof meta>;

const actionButtons = [
  { icon: <Copy className="size-5" />, label: "Copy", key: "copy", action: () => {} },
  { icon: <Edit className="size-5" />, label: "Edit", key: "edit", action: () => {} },
  { icon: <Share2 className="size-5" />, label: "Share", key: "share", action: () => {} },
  { icon: <Trash className="size-5" />, label: "Delete", key: "delete", action: () => {} },
];

export const Primary: Story = {
  args: {
    direction: "right",
    actionButtons,
    triggerLabel: "Acciones del documento",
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
