// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import WeatherCard from "./weather-card";

const meta = {
  title: "Widget/Weather Card",
  component: WeatherCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof WeatherCard>;

type Story = StoryObj<typeof meta>;

export const TokyoMorning: Story = {
  name: "Mañana en Tokio",
  args: {
    city: "Tokyo",
    temperature: 19,
    feelsLike: 21,
    high: 24,
    low: 9,
  },
};

export const NycRain: Story = {
  name: "Lluvia en Nueva York",
  args: {
    city: "New York",
    temperature: 12,
    feelsLike: 10,
    high: 14,
    low: 8,
  },
};

/** Demo del libro: renderiza la historia «TokyoMorning» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = TokyoMorning as any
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
