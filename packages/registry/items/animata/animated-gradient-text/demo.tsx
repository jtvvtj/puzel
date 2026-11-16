// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { ArrowRight, Combine } from "lucide-react";
import AnimatedGradientText from "./animated-gradient-text";
import { Separator } from "@reg/shadcn/separator/separator";

const meta = {
  title: "Text/Animated Gradient Text",
  component: AnimatedGradientText,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof AnimatedGradientText>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: "¡Hola, mundo!",
    className: "text-6xl",
  },
};

export const CustomColors: Story = {
  args: {
    children: (
      <>
        <Combine className="h-4 w-4 text-blue-400" />{" "}
        <Separator className="mx-2 h-4" orientation="vertical" />{" "}
        <span>Custom children & colors</span>
        <ArrowRight className="ml-1 h-4 w-4 text-blue-400" />{" "}
      </>
    ),
    className:
      "text-lg inline-flex cursor-pointer items-center rounded-lg border-2 hover:border-sky-500 border-sky-300 bg-muted px-3 py-1  md:border-4 md:px-6 md:py-2 md:text-2xl font-bold from-blue-300 via-blue-600 to-purple-300",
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
