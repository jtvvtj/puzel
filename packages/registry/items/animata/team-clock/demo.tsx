// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import TeamClock from "./team-clock";

const testTeamClockProps = {
  users: [
    {
      name: "Usuario 1",
      city: "New York",
      country: "USA",
      timeDifference: "-5",
      pfp: "https://avatar.vercel.sh/1",
    },
    {
      name: "Usuario 2",
      city: "London",
      country: "UK",
      timeDifference: "+5",
      pfp: "https://avatar.vercel.sh/2",
    },
  ],
  clockSize: 250,
  animationDuration: 0.3,
  accentColor: "#34D399",
  backgroundColor: "#ECFDF5",
  textColor: "#065F46",
  borderColor: "#D1FAE5",
  hoverBackgroundColor: "#D1FAE5",
  showSeconds: true,
  use24HourFormat: false,
};

const meta = {
  title: "Widget/Team Clock",
  component: TeamClock,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof TeamClock>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: testTeamClockProps,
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
