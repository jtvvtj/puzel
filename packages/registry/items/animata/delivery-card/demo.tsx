// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import DeliveryCard from "./delivery-card";

const meta = {
  title: "Widget/Delivery Card",
  component: DeliveryCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof DeliveryCard>;

type Story = StoryObj<typeof meta>;

export const OutForDelivery: Story = {
  name: "En reparto",
  args: {
    progress: 62,
    arrivalTime: "12:40",
    location: "Mission District",
    timeAgo: "8 min",
    simulateProgress: false,
  },
};

export const LiveDemo: Story = {
  name: "Demo en vivo",
  args: {
    progress: 20,
    arrivalTime: "09:26",
    location: "Pokhara",
    timeAgo: "30 min",
    simulateProgress: true,
  },
};

/** Demo del libro: renderiza la historia «OutForDelivery» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = OutForDelivery as any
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
