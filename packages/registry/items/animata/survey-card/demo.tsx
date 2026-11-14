// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import SurveyCard from "./survey-card";

const meta = {
  title: "Card/Survey Card",
  component: SurveyCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof SurveyCard>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    items: [
      {
        vote: 50,
        itemName: "Charmander",
      },
      {
        vote: 60,
        itemName: "Pikachu",
      },
      {
        vote: 20,
        itemName: "Squirtle",
      },
    ],
    width: 250, // Fixed width
    surveyTitle: "¿Encuesta Pokémon?",
  },
  render: (args) => {
    return (
      <>
        <strong className="my-2 p-3 text-3xl text-blue-500">Survey Card</strong>
        <div className="group rounded-xl border bg-white p-9 shadow-2xl">
          {/* Adjust width to be fixed and control growth by width */}
          <div className="border-bottom relative box-border h-auto w-full overflow-visible">
            <SurveyCard {...args} />
          </div>
        </div>
      </>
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
