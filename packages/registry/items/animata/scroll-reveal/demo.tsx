// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { Baby, File } from "lucide-react";
import ScrollReveal from "./scroll-reveal";

const meta = {
  title: "Text/Scroll Reveal",
  component: ScrollReveal,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof ScrollReveal>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    className: "md:text-2xl",
    children: (
      <>
        This component reveals its children{" "}
        <Baby className="scroll-baby size-5 transition-opacity duration-75 ease-in-out md:size-8" />{" "}
        as you scroll down the page{" "}
        <File className="scroll-file size-5 transition-opacity duration-75 ease-in-out md:size-8" />
        .
        <div className="my-4 w-full" />
        It uses a sticky container with a fixed height and a large space at the bottom. Finally, it
        calculates the scroll position and applies an opacity effect to each child based on its
        position.
        <div className="mt-4 w-full">Node with children.</div>
      </>
    ),
  },
};

export const TextOnly: Story = {
  args: {
    className: "md:text-3xl text-blue-200 dark:text-blue-800",
    children:
      "Usa un contenedor fijo con altura determinada y un gran espacio al final. Luego calcula la posición del scroll y aplica opacidad a cada hijo según su posición.",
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
