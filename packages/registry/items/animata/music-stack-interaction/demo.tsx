// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import MusicStackInteraction from "./music-stack-interaction";

const meta = {
  title: "Widget/Music Stack Interaction",
  component: MusicStackInteraction,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof MusicStackInteraction>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    albums: [
      {
        id: 1,
        title: "The Dark Side of the Moon",
        artist: "Pink Floyd",
        cover: "https://images.unsplash.com/photo-1569424758782-cba94e6165fd",
      },
      {
        id: 2,
        title: "Abbey Road",
        artist: "The Beatles",
        cover: "https://images.unsplash.com/photo-1516410529446-2c777cb7366d",
      },
      {
        id: 3,
        title: "Thriller",
        artist: "Michael Jackson",
        cover: "https://images.unsplash.com/photo-1559406041-c7d2b2e98690",
      },
      {
        id: 4,
        title: "The Wall",
        artist: "Pink Floyd",
        cover: "https://images.unsplash.com/photo-1528822234686-beae35cab346",
      },
    ],
  },
  render: (args) => {
    return (
      <div className="flex w-auto items-center justify-center rounded-xl border bg-gray-900 p-4 text-white shadow-2xl">
        <MusicStackInteraction {...args} />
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
