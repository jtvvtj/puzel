// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import VpnConnection from "./vpn-widget";

const meta = {
  title: "Widget/VPN Connection",
  component: VpnConnection,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof VpnConnection>;

type Story = StoryObj<typeof meta>;

export const Connected: Story = {
  name: "Connected",
  args: {
    serverName: "Tokyo",
    latency: "48 ms",
    downloadMbps: "112.3",
    defaultConnected: true,
  },
};

export const Disconnected: Story = {
  name: "Disconnected",
  args: {
    serverName: "Frankfurt",
    latency: "—",
    downloadMbps: "0",
    defaultConnected: false,
  },
};

/** Demo del libro: renderiza la historia «Connected» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = Connected as any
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
