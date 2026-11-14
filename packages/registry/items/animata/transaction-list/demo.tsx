// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { ChefHat, Receipt, Signal } from "lucide-react";
import TransactionList from "./transaction-list";

const meta = {
  title: "List/Transaction List",
  component: TransactionList,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: { transactions: { control: { type: "object" } } },
} satisfies Meta<typeof TransactionList>;

type Story = StoryObj<typeof meta>;

const transactions = [
  {
    id: "67593",
    name: "Netflix",
    type: "Subscription",
    amount: -6.99,
    date: "26 de septiembre",
    time: "12:01 am",
    icon: <Receipt className="h-10 w-10 p-2 text-white" />,
    paymentMethod: "Tarjeta de crédito",
    cardLastFour: "9342",
    cardType: "visa",
  },
  {
    id: "67482",
    name: "Verizon",
    type: "Recarga móvil",
    amount: -4.05,
    date: "24 de septiembre",
    time: "05:18 pm",
    icon: <Signal className="h-10 w-10 p-2 text-white" />,
    paymentMethod: "Tarjeta de crédito",
    cardLastFour: "2316",
    cardType: "mastercard",
  },
  {
    id: "52363",
    name: "Figma",
    type: "Subscription",
    amount: -15.0,
    date: "15 de septiembre",
    time: "01:11 pm",
    icon: <Receipt className="h-10 w-10 p-2 text-white" />,
    paymentMethod: "Tarjeta de crédito",
    cardLastFour: "9342",
    cardType: "visa",
  },
  {
    id: "54635",
    name: "Rive",
    type: "Subscription",
    amount: -32.0,
    date: "16 de septiembre",
    time: "02:11 pm",
    icon: <Receipt className="h-10 w-10 p-2 text-white" />,
    paymentMethod: "Tarjeta de crédito",
    cardLastFour: "9342",
    cardType: "mastercard",
  },
  {
    id: "52342",
    name: "Big Belly Burger",
    type: "Restaurant",
    amount: -12.05,
    date: "12 de septiembre",
    time: "09:06 pm",
    icon: <ChefHat className="h-10 w-10 p-2 text-white" />,
    paymentMethod: "Tarjeta de crédito",
    cardLastFour: "2316",
    cardType: "visa",
  },
];

export const Primary: Story = {
  args: {
    transactions: transactions,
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
