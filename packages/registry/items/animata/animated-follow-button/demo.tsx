// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import AnimatedFollowButton from "./animated-follow-button";

const meta: Meta<typeof AnimatedFollowButton> = {
  title: "Button/Animated Follow Button",
  component: AnimatedFollowButton,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    initialText: { control: "text" },
    changeText: { control: "text" },
    className: { control: "text" },
    changeTextClassName: { control: "text" },
  },
};

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    initialText: "Seguir",
    changeText: "¡Siguiendo!",
    className: "h-16 bg-green-100 text-green-700 flex rounded-full items-center justify-center",
    changeTextClassName:
      "h-16 bg-green-700 text-green-100 rounded-full text-white flex items-center justify-center",
    animationType: "up-to-down",
  },
  render: (args) => (
    <div className="flex h-40 items-center justify-center">
      <AnimatedFollowButton {...args} />
    </div>
  ),
};

export const DifferentAnimations: Story = {
  args: {},
  render: () => {
    const buttons = [
      {
        initialText: "Default",
        changeText: "Up To Down",
        animationType: "up-to-down" as const,
        color: "blue",
      },
      {
        initialText: "Haz clic",
        changeText: "Down To Up",
        animationType: "down-to-up" as const,
        color: "zinc",
      },
      {
        initialText: "Haz clic",
        changeText: "Acercar",
        animationType: "zoom-in" as const,
        color: "red",
      },
    ];

    return (
      <div className="grid grid-cols-3 gap-6 h-60 w-full items-center justify-center">
        {buttons.map(({ initialText, changeText, animationType, color }, idx) => (
          <AnimatedFollowButton
            key={idx}
            className={`h-16 flex items-center justify-center rounded-xl bg-${color}-100 text-${color}-600`}
            changeTextClassName={`h-16 bg-${color}-600 text-${color}-100 rounded-xl text-white flex items-center justify-center`}
            initialText={<span className="inline-flex items-center">{initialText}</span>}
            changeText={<span className="inline-flex items-center">{changeText}</span>}
            animationType={animationType}
          />
        ))}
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
