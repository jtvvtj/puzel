// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { BadgeAlert } from "lucide-react";
import MovingGradient from "./moving-gradient";

const meta = {
  title: "Background/Moving Gradient",
  component: MovingGradient,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof MovingGradient>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    animated: true,
    className: "rounded-xl shadow-md",
    children: (
      <div className="w-64 p-4">
        <h4 className="text-md mb-2 flex flex-row items-center gap-2 font-bold text-orange-500">
          <BadgeAlert />
          <span>Priority notifications</span>
        </h4>
        <p className="break-words text-sm text-black/80">
          You can set up priority notifications to be alerted on your phone or computer for
          important emails.
        </p>
      </div>
    ),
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
