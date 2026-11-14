// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import VerticalTiles from "./vertical-tiles";

const meta = {
  title: "Preloader/Vertical Tiles",
  component: VerticalTiles,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    tileClassName: { control: "text" },
    minTileWidth: { control: { type: "number", min: 20, max: 200, step: 1 } },
    animationDuration: { control: { type: "number", min: 0.1, max: 5, step: 0.1 } },
    animationDelay: { control: { type: "number", min: 0, max: 2, step: 0.1 } },
    stagger: { control: { type: "number", min: 0, max: 2, step: 0.1 } },
  },
} satisfies Meta<typeof VerticalTiles>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    tileClassName: "bg-linear-to-r from-zinc-100 to-zinc-300",
    minTileWidth: 32,
    animationDuration: 0.5,
    animationDelay: 1,
    stagger: 0.05,
    children: (
      <div className="flex h-full w-full items-center justify-center bg-zinc-800 p-24">
        <p className="text-2xl font-extrabold text-white">Welcome to our amazing website!</p>
      </div>
    ),
  },
};

export const Narrow: Story = {
  args: {
    tileClassName: "bg-linear-to-r from-zinc-100 to-zinc-300",
    minTileWidth: 16,
    animationDuration: 0.5,
    animationDelay: 1,
    stagger: 0.05,
    children: (
      <div className="flex h-96 w-28 items-center justify-center bg-zinc-800 p-24">
        <p className="text-center text-2xl font-extrabold text-white">
          Welcome to our amazing website!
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
