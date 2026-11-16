import { Code, List, LayoutGrid as SquaresFour } from "lucide-react";
// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import GooeyTabs from "./gooey-tabs";

const meta = {
  title: "Tabs/Gooey Tabs",
  component: GooeyTabs,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  args: {
    children: null,
  },
  argTypes: {
    children: { control: false },
  },
} satisfies Meta<typeof GooeyTabs>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { children: null },
  render: () => (
    <GooeyTabs defaultActiveIndex={2}>
      <GooeyTabs.List>
        <GooeyTabs.Tab color="bg-zinc-600 hover:bg-zinc-700 active:bg-zinc-900" label="API">
          <GooeyTabs.Icon>
            <Code aria-hidden />
          </GooeyTabs.Icon>
          <GooeyTabs.Label>API</GooeyTabs.Label>
        </GooeyTabs.Tab>
        <GooeyTabs.Tab color="bg-zinc-600 hover:bg-zinc-700 active:bg-zinc-900" label="Docs">
          <GooeyTabs.Icon>
            <List aria-hidden />
          </GooeyTabs.Icon>
          <GooeyTabs.Label>Docs</GooeyTabs.Label>
        </GooeyTabs.Tab>
        <GooeyTabs.Tab
          color="bg-violet-600 hover:bg-violet-700 active:bg-violet-900"
          label="Components"
        >
          <GooeyTabs.Icon>
            <SquaresFour aria-hidden />
          </GooeyTabs.Icon>
          <GooeyTabs.Label>Components</GooeyTabs.Label>
        </GooeyTabs.Tab>
      </GooeyTabs.List>
    </GooeyTabs>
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
