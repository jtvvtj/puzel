// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import TiltedCover from "./tilted-cover";

const meta = {
  title: "Image/Tilted Cover",
  component: TiltedCover,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    direction: {
      control: { type: "select" },
      options: ["left", "right"],
    },
  },
} satisfies Meta<typeof TiltedCover>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    direction: "left",
    tiltCover: true,
    image: {
      alt: "Statue of Liberty",
      src: "https://plus.unsplash.com/premium_vector-1689096845649-80579c8bb9ce?bg=FFFFFF&w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    },
    children: (
      <div className="p-2">
        <div className="mb-2 text-sm font-semibold text-foreground">Statue of Liberty</div>
        <p className="text-sm text-muted-foreground">
          The Statue of Liberty is a colossal neoclassical sculpture on Liberty Island in New York
          Harbor, within New York City.{" "}
        </p>
      </div>
    ),
  },
};

export const Reverse: Story = {
  args: {
    direction: "right",
    image: {
      alt: "Escritorio",
      src: "https://plus.unsplash.com/premium_vector-1709299689737-3bddaa02fa7e?bg=FFFFFF&q=80&w=3600&auto=format&fit=crop&ixlib=rb-4.0.3",
    },
    children: (
      <div className="p-2">
        <div className="mb-2 text-sm font-semibold text-foreground/80">Work desk</div>
        <p className="text-sm text-muted-foreground">
          A work desk with a laptop, a cup of coffee, and a plant.{" "}
        </p>
      </div>
    ),
  },
};

export const Multiple: Story = {
  args: {},
  render: () => {
    return (
      <div className="flex w-full flex-wrap items-center justify-center">
        <TiltedCover
          image={{
            alt: "Statue of Liberty",
            src: "https://plus.unsplash.com/premium_vector-1689096845649-80579c8bb9ce?bg=FFFFFF&w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
          }}
        >
          <div className="p-2">
            <div className="mb-2 text-sm font-semibold text-foreground/80">Statue of Liberty</div>
            <p className="text-sm text-muted-foreground">
              The Statue of Liberty is a colossal neoclassical sculpture on Liberty Island in New
              York Harbor, within New York City.
            </p>
          </div>
        </TiltedCover>

        <TiltedCover
          direction="right"
          tiltCover={false}
          cover={
            <div className="p-2 text-sm text-blue-500">
              <strong>Hello</strong>, I am a <span className="underline">cover</span>.
              <div>
                I am not <i>tilted</i>. I am not an image.
              </div>
            </div>
          }
        >
          <div className="p-2">
            <div className="mb-2 text-sm font-semibold text-foreground/80">Custom</div>
            <p className="text-sm text-muted-foreground">This is a non-image tilted cover.</p>
          </div>
        </TiltedCover>

        <TiltedCover
          direction="right"
          image={{
            alt: "Escritorio",
            src: "https://plus.unsplash.com/premium_vector-1709299689737-3bddaa02fa7e?bg=FFFFFF&q=80&w=3600&auto=format&fit=crop&ixlib=rb-4.0.3",
          }}
        >
          <div className="p-2">
            <div className="mb-2 text-sm font-semibold text-foreground/80">Work desk</div>
            <p className="text-sm text-muted-foreground">
              A work desk with a laptop, a cup of coffee, and a plant.{" "}
            </p>
          </div>
        </TiltedCover>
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
