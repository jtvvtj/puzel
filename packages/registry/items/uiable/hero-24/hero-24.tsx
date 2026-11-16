"use client"

import { useEffect, useId, useRef, useState } from "react"

// shadcn
import { Button } from "@reg/shadcn/button/button"

// third-party
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"

// assets
import { ArrowRight, ArrowUpRight } from "lucide-react"

// ------------------------------ | CONSTANTS | ------------------------------ //

const BADGE_TEXT = "SIPC insured · 0.25% flat fee · $5 minimum · "
const WORD_INTERVAL_MS = 2200
const COUNT_UP_DURATION_S = 1.2
const EYEBROW = "AI-managed investing"
const HERO_LEAD = "Your AI-Powered"
const HERO_WORDS = [
  "Investment Partner",
  "Wealth Manager",
  "Financial Assistant",
]
const LONGEST_WORD = "Financial Assistant"
const HERO_DESCRIPTION =
  "Fenvo is an AI-managed investment account. Set your goals, and it invests and rebalances for you for a flat 0.25% fee."
const PERKS = ["$5 minimum", "No hidden charges", "SIPC insured"]

const PORTFOLIO_VALUE = 24650
const MONTHLY_BARS = [38, 44, 41, 52, 49, 58, 63, 60, 71, 78, 84, 100]
const ALLOCATION = [
  { label: "Stocks", value: 62, className: "bg-lime-300" },
  { label: "Bonds", value: 28, className: "bg-white" },
  { label: "Cash", value: 10, className: "bg-emerald-500" },
]

const STATS = [
  { to: 120, suffix: "K+", label: "Active investors" },
  { to: 2.4, prefix: "$", suffix: "B", decimals: 1, label: "Assets managed" },
  { to: 4.9, suffix: "/5", decimals: 1, label: "Average rating" },
  { to: 0.25, suffix: "%", decimals: 2, label: "Flat annual fee" },
]

// ------------------------------ | HELPERS | ------------------------------ //

function WordRotator() {
  const shouldReduceMotion = useReducedMotion()
  const [wordIndex, setWordIndex] = useState(0)

  useEffect(() => {
    if (shouldReduceMotion) return

    const timer = setTimeout(
      () => setWordIndex((current) => (current + 1) % HERO_WORDS.length),
      WORD_INTERVAL_MS
    )

    return () => clearTimeout(timer)
  }, [wordIndex, shouldReduceMotion])

  return (
    <span
      aria-hidden="true"
      className="mt-2 inline-grid overflow-hidden rounded-2xl bg-lime-300/25 px-4 pb-1.5 whitespace-nowrap text-lime-300"
    >
      <span className="invisible col-start-1 row-start-1">{LONGEST_WORD}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={HERO_WORDS[wordIndex]}
          className="col-start-1 row-start-1"
          initial={{ opacity: 0, y: "60%" }}
          animate={{ opacity: 1, y: "0%" }}
          exit={{ opacity: 0, y: "-60%" }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.4 }}
        >
          {HERO_WORDS[wordIndex]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function CountUp({
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
}: {
  to: number
  prefix?: string
  suffix?: string
  decimals?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })
  const shouldReduceMotion = useReducedMotion()
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (!isInView || shouldReduceMotion) return

    const controls = animate(0, to, {
      duration: COUNT_UP_DURATION_S,
      ease: "easeOut",
      onUpdate: setCurrent,
    })

    return () => controls.stop()
  }, [isInView, shouldReduceMotion, to])

  const format = (value: number) =>
    `${prefix}${value.toFixed(decimals)}${suffix}`

  return (
    <span ref={ref}>
      <span className="sr-only">{format(to)}</span>
      <span aria-hidden="true">
        {format(shouldReduceMotion ? to : current)}
      </span>
    </span>
  )
}

function CircleBadge() {
  const shouldReduceMotion = useReducedMotion()
  const pathId = useId()

  return (
    <a
      href="/sign-up"
      aria-label={`${BADGE_TEXT}Get started`}
      className="absolute inset-e-4 bottom-6 z-10 hidden size-28 items-center justify-center rounded-full bg-lime-300 text-emerald-950 md:flex lg:inset-e-10 lg:bottom-10 lg:size-36"
    >
      <motion.svg
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="absolute inset-0 size-full"
        animate={shouldReduceMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 18, ease: "linear", repeat: Infinity }}
      >
        <defs>
          <path
            id={pathId}
            d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"
          />
        </defs>
        <text className="fill-current text-[8px] font-semibold uppercase">
          <textPath href={`#${pathId}`} textLength="272" lengthAdjust="spacing">
            {BADGE_TEXT}
          </textPath>
        </text>
      </motion.svg>

      <span className="flex size-14 items-center justify-center rounded-full bg-emerald-950 text-lime-300">
        <ArrowUpRight aria-hidden="true" className="size-6" />
      </span>
    </a>
  )
}

function PortfolioPanel() {
  const shouldReduceMotion = useReducedMotion()
  const [value, setValue] = useState(shouldReduceMotion ? PORTFOLIO_VALUE : 0)

  useEffect(() => {
    if (shouldReduceMotion) return

    const controls = animate(0, PORTFOLIO_VALUE, {
      duration: 1.8,
      delay: 0.3,
      ease: "easeOut",
      onUpdate: setValue,
    })

    return () => controls.stop()
  }, [shouldReduceMotion])

  return (
    <div
      aria-hidden="true"
      className="relative rounded-[2.5rem] bg-emerald-900 p-7 text-white sm:p-9"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-100/70">Your portfolio</p>
          <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
            {Math.round(value).toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <span className="rounded-full bg-lime-300 px-3 py-1 text-sm font-semibold text-emerald-950">
          +8.5%
        </span>
      </div>

      <div className="mt-8 flex h-40 items-end gap-2">
        {MONTHLY_BARS.map((height, index) => {
          const isLast = index === MONTHLY_BARS.length - 1

          return (
            <motion.span
              key={index}
              style={{ height: `${height}%`, originY: 1 }}
              className={`flex-1 rounded-t-lg ${isLast ? "bg-lime-300" : "bg-emerald-700"}`}
              initial={shouldReduceMotion ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{
                duration: 0.6,
                delay: 0.2 + index * 0.05,
                ease: "easeOut",
              }}
            />
          )
        })}
      </div>

      <div className="mt-8">
        <div className="flex h-3 overflow-hidden rounded-full">
          {ALLOCATION.map((item) => (
            <span
              key={item.label}
              style={{ width: `${item.value}%` }}
              className={item.className}
            />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {ALLOCATION.map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              <span className={`size-2.5 rounded-full ${item.className}`} />
              <span className="text-emerald-100/70">{item.label}</span>
              <span className="font-semibold">{item.value}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// ------------------------------ | HERO 24 | ------------------------------ //

export default function Hero24() {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="relative bg-emerald-950 text-stone-50"
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-28 pb-14 sm:px-10 lg:px-8 lg:pt-36 lg:pb-44">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col items-start gap-7 lg:col-span-7">
            <p className="text-sm font-semibold tracking-widest uppercase">
              <span
                aria-hidden="true"
                className="mr-3 inline-block h-px w-8 bg-current align-middle"
              />
              {EYEBROW}
            </p>

            <h1
              id={headingId}
              aria-label={`${HERO_LEAD} ${HERO_WORDS[0]}`}
              className="text-[clamp(2.25rem,9vw,4rem)] leading-[1.02] font-semibold tracking-tight text-stone-50 lg:text-6xl xl:text-[4.25rem]"
            >
              <span aria-hidden="true" className="block">
                {HERO_LEAD}
              </span>
              <WordRotator />
            </h1>

            <p className="max-w-lg text-lg leading-8 text-pretty text-stone-50/75">
              {HERO_DESCRIPTION}
            </p>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button
                nativeButton={false}
                role="link"
                render={<a href="/sign-up" />}
                size="lg"
                className="h-14 gap-3 rounded-full bg-lime-300 px-9 text-base font-semibold text-emerald-950 hover:bg-lime-200"
              >
                Get started free
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>

              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-stone-50/70">
                {PERKS.map((perk) => (
                  <li key={perk}>{perk}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5">
            <PortfolioPanel />
          </div>
        </div>

        <ul className="mt-16 grid grid-cols-2 gap-y-8 border-t border-white/20 pt-10 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <li
              key={stat.label}
              className={`lg:px-8 ${index > 0 ? "lg:border-l lg:border-white/20" : "lg:pl-0"}`}
            >
              <p className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                <CountUp
                  to={stat.to}
                  prefix={stat.prefix}
                  suffix={stat.suffix}
                  decimals={stat.decimals}
                />
              </p>
              <p className="mt-2 text-sm text-stone-50/70">{stat.label}</p>
            </li>
          ))}
        </ul>
      </div>

      <CircleBadge />
    </section>
  )
}

export { Hero24 }
