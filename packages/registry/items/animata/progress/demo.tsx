// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import Progress from "./progress";

const meta = {
  title: "Graphs/Progress",
  component: Progress,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    progress: {
      control: {
        type: "range",
        min: 0,
        max: 100,
        step: 1,
      },
    },
  },
} satisfies Meta<typeof Progress>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    progress: 30,
  },
  render: (args) => {
    return (
      <div className="rounded bg-zinc-400 p-8">
        <strong className="font-normal text-gray-50">
          <strong>{args.progress}%</strong> progress
        </strong>
        {/** The height & width are important */}
        <div className="h-[12px] w-96">
          <Progress {...args} />
        </div>
      </div>
    );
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
