// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }

import { ArrowRight } from "lucide-react";

import CardStack, { useCardStack } from "./card-stack";
import {
  CARD_STACK_MASK_IDS,
  CardStackProfileCard,
  type CardStackProfileItem,
  CardStackProfileLiveRegion,
  CardStackProfileMasks,
} from "./card-stack-profile";

const demoCards: CardStackProfileItem[] = [
  {
    id: "hari",
    image:
      "https://assets.lummi.ai/assets/QmPyqQgSM8sDVrcQxRwUA6fTDaeXkLMvpf6Z3Kx4aCg3pU?auto=format&w=500",
    title: "Hari Lamichhane",
    tagline: "Ingeniera de software",
    counts: { like: 142, comment: 23 },
    maskId: CARD_STACK_MASK_IDS[0],
  },
  {
    id: "sudha",
    image:
      "https://assets.lummi.ai/assets/QmVDPTUj31YYC4ycLmn3r1FhuSZDHBdK4d3Pk4gdbyB5MZ?auto=format&w=200",
    title: "Sudha Shrestha",
    tagline: "Ingeniero de ML",
    counts: { like: 98, comment: 17 },
    maskId: CARD_STACK_MASK_IDS[1],
  },
  {
    id: "sofia",
    image:
      "https://assets.lummi.ai/assets/QmXp6StB1i36XHbbmppop5AwtQgnyom8bYTZqPkLVNGJnk?auto=format&w=200",
    title: "Sofia",
    tagline: "Ingeniera de software",
    counts: { like: 176, comment: 41 },
    maskId: CARD_STACK_MASK_IDS[2],
  },
  {
    id: "someone",
    image:
      "https://assets.lummi.ai/assets/QmWmYYozQAtxLohY8Hy1yopo4ds25KokJfNdtqybXnR5cw?auto=format&w=200",
    title: "Someone",
    tagline: "Doctor",
    counts: { like: 64, comment: 12 },
    maskId: CARD_STACK_MASK_IDS[3],
  },
  {
    id: "ammy",
    image:
      "https://assets.lummi.ai/assets/QmdybQRQqnqUKugP2e9hTaQi9GUciQkBADkrMVJ6GERsS2?auto=format&w=200",
    title: "Ammy",
    tagline: "Pilot",
    counts: { like: 211, comment: 33 },
    maskId: CARD_STACK_MASK_IDS[0],
  },
  {
    id: "bhagwati",
    image:
      "https://assets.lummi.ai/assets/QmaEVTC9eFZtSLTJmMVNpd2t9ctw1BXPzQKV4rhja62Y5z?auto=format&w=1500",
    title: "Bhagwati",
    tagline: "Pharmacist",
    counts: { like: 87, comment: 9 },
    maskId: CARD_STACK_MASK_IDS[1],
  },
];

function StoryLiveRegion() {
  const { activeItem } = useCardStack<CardStackProfileItem>();
  return <CardStackProfileLiveRegion item={activeItem} />;
}

const meta = {
  title: "Card/Card Stack",
  component: CardStack,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  argTypes: {
    items: { control: false },
    depth: { control: { type: "number", min: 1, max: 3 } },
  },
} satisfies Meta<typeof CardStack>;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    items: demoCards,
    depth: 3,
    children: null,
  },
  render: ({ items, depth }) => (
    <div className="full-content w-full">
      <CardStack items={items} depth={depth}>
        <section
          aria-label="Pila de tarjetas interactiva"
          className="relative mx-auto w-full max-w-sm overflow-hidden"
        >
          <CardStackProfileMasks />

          <div className="relative flex flex-col px-4 pb-10 pt-16 sm:px-6 sm:pt-20">
            <StoryLiveRegion />

            <CardStack.Viewport className="min-h-[26rem] pt-20 sm:min-h-[28rem] sm:pt-24">
              <CardStack.List>
                {(item: CardStackProfileItem, index, layer) => (
                  <CardStackProfileCard
                    key={item.id}
                    item={item}
                    index={index}
                    layer={layer}
                    footerTrailing={
                      index === 0 ? (
                        <CardStack.Trigger aria-label="Mostrar la siguiente tarjeta" className="ml-auto">
                          <ArrowRight
                            aria-hidden
                            className="size-6 shrink-0 text-muted-foreground"
                          />
                        </CardStack.Trigger>
                      ) : (
                        <ArrowRight
                          aria-hidden
                          className="ml-auto size-6 shrink-0 text-muted-foreground"
                        />
                      )
                    }
                  />
                )}
              </CardStack.List>
            </CardStack.Viewport>
          </div>
        </section>
      </CardStack>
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
