// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { Codepen, Facebook, Github, Instagram, Linkedin, Twitch, Twitter, Youtube } from "./brand-icons";
import FlowerMenu from "./flower-menu";

const meta = {
  title: "Fabs/Flower Menu",
  component: FlowerMenu,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof FlowerMenu>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    menuItems: [
      { icon: Github, href: "https://github.com/", label: "GitHub" },
      { icon: Twitter, href: "https://twitter.com/", label: "Twitter" },
      { icon: Instagram, href: "https://instagram.com/", label: "Instagram" },
      { icon: Linkedin, href: "https://www.linkedin.com/", label: "LinkedIn" },
      { icon: Youtube, href: "https://www.youtube.com/", label: "YouTube" },
      { icon: Twitch, href: "https://www.twitch.tv/", label: "Twitch" },
      { icon: Facebook, href: "https://www.facebook.com/", label: "Facebook" },
      { icon: Codepen, href: "https://www.codepen.io/", label: "Codepen" },
    ],
    iconColor: "#ffffff",
    backgroundColor: "rgba(0, 0, 0, 0.92)",
    animationDuration: 220,
    togglerSize: 44,
    triggerLabel: "Redes sociales",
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
