// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { useState } from "react";
import ReminderScheduler from "./reminder-scheduler";

const meta = {
  title: "Card/Reminder Scheduler",
  component: ReminderScheduler,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    isRepeating: { control: "boolean" },
    repeatInterval: { control: "text" },
  },
} satisfies Meta<typeof ReminderScheduler>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  render: (args) => {
    const [isRepeating, setIsRepeating] = useState(args.isRepeating);
    const [repeatInterval, setRepeatInterval] = useState(args.repeatInterval);

    const toggleRepeating = () => {
      setIsRepeating((prev) => !prev);
    };

    return (
      <ReminderScheduler
        {...args}
        isRepeating={isRepeating}
        toggleRepeating={toggleRepeating}
        repeatInterval={repeatInterval}
        setRepeatInterval={setRepeatInterval}
        daysOfWeek={["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]}
      />
    );
  },
  args: {
    isRepeating: true,
    repeatInterval: "Weekly",
    toggleRepeating: () => {},
    setRepeatInterval: () => {},
    daysOfWeek: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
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
