// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import Pricing from "./pricing";

const meta = {
  title: "Section/Pricing",
  component: Pricing,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    width: {
      control: { type: "select" },
      options: ["sm", "md", "lg", "xl"],
    },
    outerRadius: {
      control: { type: "select" },
      options: ["normal", "rounded", "moreRounded"],
    },
    padding: {
      control: { type: "select" },
      options: ["small", "medium", "large"],
    },
  },
} satisfies Meta<typeof Pricing>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    plans: [
      { name: "Free", monthlyPrice: "$0.00", yearlyPrice: "$0.00" },
      { name: "Starter", monthlyPrice: "$9.99", yearlyPrice: "$99.99", popular: true },
      { name: "Pro", monthlyPrice: "$19.99", yearlyPrice: "$199.99" },
    ],
    width: "md",
    outerRadius: "rounded",
    padding: "medium",
  },
};

export const CustomPlans: Story = {
  args: {
    plans: [
      { name: "Basic", monthlyPrice: "$4.99", yearlyPrice: "$49.99" },
      { name: "Standard", monthlyPrice: "$14.99", yearlyPrice: "$149.99", popular: true },
      { name: "Premium", monthlyPrice: "$24.99", yearlyPrice: "$249.99" },
      { name: "Enterprise", monthlyPrice: "$49.99", yearlyPrice: "$499.99" },
    ],
    width: "xl",
    outerRadius: "moreRounded",
    padding: "large",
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
