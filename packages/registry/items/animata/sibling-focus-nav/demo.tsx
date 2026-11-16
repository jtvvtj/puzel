import { ArrowRight } from "lucide-react";
// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import SiblingFocusNav from "./sibling-focus-nav";
import { cn } from "@reg/lib/utils";

const FOOTER_LINKS = ["Docs", "Changelog", "GitHub", "Terms", "Privacy"] as const;

/** Warm editorial palette for the blur demo. */
const BLUR_DEMO = {
  teaGreen: "#ccd5ae",
  beige: "#e9edc9",
  cornsilk: "#fefae0",
  papayaWhip: "#faedcd",
  lightBronze: "#d4a373",
  /** Darkened bronze for readable type on cornsilk. */
  link: "#6b4a28",
} as const;

const footerLinkClassName = cn(
  "gap-1.5 text-[12px] font-medium tracking-[0.02em] text-white/92",
  "focus-visible:ring-white/70 focus-visible:ring-offset-0 lg:min-h-0",
);

function FooterGradientFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="full-content flex w-full min-w-[min(100%,36rem)] items-end bg-[linear-gradient(180deg,oklch(0.11_0.038_258),oklch(0.52_0.16_264))] px-8 py-12 sm:px-10"
      style={{ minHeight: "min(42vh, 20rem)" }}
    >
      <div className="w-full max-w-3xl">{children}</div>
    </div>
  );
}

const meta = {
  title: "Container/Sibling Focus Nav",
  component: SiblingFocusNav,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SiblingFocusNav>;

type Story = StoryObj<typeof meta>;

/** Lucien-style footer row — opacity mode on a dark gradient. */
export const Primary: Story = {
  render: () => (
    <FooterGradientFrame>
      <SiblingFocusNav aria-label="Enlaces del pie" className="flex-wrap">
        {FOOTER_LINKS.map((label) => (
          <SiblingFocusNav.Link key={label} href="#" className={footerLinkClassName}>
            <ArrowRight
              aria-hidden
              className="relative top-px size-[1em] shrink-0 text-white/55"
            />
            <span className="leading-none">{label}</span>
          </SiblingFocusNav.Link>
        ))}
      </SiblingFocusNav>
    </FooterGradientFrame>
  ),
};

/** Editorial nav — blur mode on a solid cornsilk surface. */
export const Blur: Story = {
  render: () => (
    <div
      className="full-content flex w-full min-w-[min(100%,36rem)] flex-col justify-center px-8 py-12 sm:px-10"
      style={{
        minHeight: "min(42vh, 20rem)",
        backgroundColor: BLUR_DEMO.cornsilk,
      }}
    >
      <SiblingFocusNav
        mode="blur"
        spacingAxis="none"
        aria-label="Navegación del estudio"
        className="flex-wrap [&>a:not(:last-child)]:pe-8 sm:[&>a:not(:last-child)]:pe-10"
      >
        {["Work", "Studio", "Journal", "Contact"].map((label) => (
          <SiblingFocusNav.Link
            key={label}
            href="#"
            className="font-(family-name:--font-display) text-2xl tracking-tight focus-visible:ring-[#d4a373] sm:text-3xl lg:min-h-0"
            style={{ color: BLUR_DEMO.link }}
          >
            {label}
          </SiblingFocusNav.Link>
        ))}
      </SiblingFocusNav>
    </div>
  ),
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
