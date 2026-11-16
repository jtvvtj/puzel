// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import CategorySkeleton from "./category-skeleton";

const meta = {
  title: "Skeleton/Category Skeleton",
  component: CategorySkeleton,
  parameters: { layout: "centered", backgrounds: { default: "dark" } },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="group/cg w-fit">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CategorySkeleton>;

type Story = StoryObj<typeof meta>;

export const Text: Story = {
  args: { variant: "text", className: "w-80" },
};

export const List: Story = {
  args: { variant: "list", className: "w-80" },
};

export const Icon: Story = {
  args: { variant: "icon", className: "w-80" },
};

export const Graphs: Story = {
  args: { variant: "graphs", className: "w-80" },
};

export const Skeleton: Story = {
  args: { variant: "skeleton", className: "w-80" },
};

export const Background: Story = {
  args: { variant: "background", className: "w-80" },
};

export const Widget: Story = {
  args: { variant: "widget", className: "w-80" },
};

export const Carousel: Story = {
  args: { variant: "carousel", className: "w-80" },
};

/** Demo del libro: renderiza la historia «Text» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = Text as any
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
