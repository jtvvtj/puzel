// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { Inbox, Landmark, PieChart } from "lucide-react";

import FluidTabs from "./fluid-tabs";

const meta = {
  title: "Tabs/Fluid Tabs",
  component: FluidTabs,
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
} satisfies Meta<typeof FluidTabs>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { children: null },
  render: () => (
    <FluidTabs defaultActiveIndex={2}>
      <FluidTabs.List aria-label="Pestañas fluidas">
        <FluidTabs.Tab>
          <FluidTabs.Label>Accounts</FluidTabs.Label>
        </FluidTabs.Tab>
        <FluidTabs.Tab>
          <FluidTabs.Icon>
            <Inbox aria-hidden />
          </FluidTabs.Icon>
          <FluidTabs.Label>Deposits</FluidTabs.Label>
        </FluidTabs.Tab>
        <FluidTabs.Tab>
          <FluidTabs.Icon>
            <PieChart aria-hidden />
          </FluidTabs.Icon>
          <FluidTabs.Label>Funds</FluidTabs.Label>
        </FluidTabs.Tab>
      </FluidTabs.List>
    </FluidTabs>
  ),
};

export const WithIcons: Story = {
  args: { children: null },
  render: () => (
    <FluidTabs defaultActiveIndex={0}>
      <FluidTabs.List aria-label="Pestañas fluidas con íconos">
        <FluidTabs.Tab>
          <FluidTabs.Icon>
            <Landmark aria-hidden />
          </FluidTabs.Icon>
          <FluidTabs.Label>Accounts</FluidTabs.Label>
        </FluidTabs.Tab>
        <FluidTabs.Tab>
          <FluidTabs.Icon>
            <Inbox aria-hidden />
          </FluidTabs.Icon>
          <FluidTabs.Label>Deposits</FluidTabs.Label>
        </FluidTabs.Tab>
        <FluidTabs.Tab>
          <FluidTabs.Icon>
            <PieChart aria-hidden />
          </FluidTabs.Icon>
          <FluidTabs.Label>Funds</FluidTabs.Label>
        </FluidTabs.Tab>
      </FluidTabs.List>
    </FluidTabs>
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
