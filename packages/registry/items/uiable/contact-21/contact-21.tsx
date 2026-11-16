"use client"

import { useId } from "react"

// shadcn
import { Button } from "@reg/shadcn/button/button"

// third-party
import { motion, useReducedMotion } from "motion/react"

// assets
import { ArrowRight, FileText, Landmark, Wallet } from "lucide-react"

// ------------------------------ | TYPES | ------------------------------ //

interface ContactStat {
  id: string
  value: string
  label: string
}

interface HelpTopic {
  id: string
  icon: typeof Landmark
  label: string
  value: string
}

// ------------------------------ | CONSTANTS | ------------------------------ //

const BACKGROUND_IMAGE = "https://cdn.uiable.com/block/fenvo-handshake.webp"

const CONTENT = {
  eyebrow: "Real people, not a phone tree",
  headingTop: "Questions about your money?",
  headingBottom: "Talk to a person.",
  description:
    "Licensed fiduciary advisors and support specialists answer by phone, chat and email. Most questions get a first reply within 4 hours during business hours.",
  primaryLabel: "Call us",
  primaryHref: "tel:+18005550142",
  secondaryLabel: "Email support",
  secondaryHref: "mailto:support@fenvo.com",
  deskTitle: "We can help with",
}

const HELP_TOPICS: HelpTopic[] = [
  {
    id: "rollover",
    icon: Landmark,
    label: "Rolling over an old 401(k)",
    value: "A rollover specialist guides you",
  },
  {
    id: "tax",
    icon: FileText,
    label: "1099 and tax documents",
    value: "Ready each tax season",
  },
  {
    id: "withdraw",
    icon: Wallet,
    label: "Withdrawals",
    value: "Paid out in 3–5 days",
  },
]

const CONTACT_STATS: ContactStat[] = [
  {
    id: "reply",
    value: "Under 4 hrs",
    label: "to a first reply in business hours",
  },
  { id: "families", value: "180,000", label: "families we look after" },
  { id: "since", value: "2019", label: "answering questions since" },
]

// ------------------------------ | HELPERS | ------------------------------ //

function DeskCard() {
  return (
    <div className="hidden w-80 flex-col gap-5 rounded-3xl border border-white/25 bg-white/10 p-6 shadow-2xl backdrop-blur-md xl:absolute xl:inset-e-12 xl:bottom-44 xl:flex">
      <p className="text-sm font-semibold text-white">{CONTENT.deskTitle}</p>
      <ul className="flex flex-col gap-4">
        {HELP_TOPICS.map((channel) => {
          const Icon = channel.icon

          return (
            <li key={channel.id} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-green-950 dark:text-mist-950"
              >
                <Icon className="size-5" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="text-xs text-white/90">{channel.label}</span>
                <span className="truncate text-sm font-semibold text-white tabular-nums">
                  {channel.value}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

//  ------------------------------ | CONTACT 21 | ------------------------------  //

export default function Contact21() {
  const headingId = useId()
  const shouldReduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby={headingId}
      className="bg-stone-50 px-4 py-10 sm:px-6 lg:px-8 dark:bg-mist-950"
    >
      <div className="relative isolate mx-auto flex min-h-144 max-w-7xl flex-col justify-between gap-12 overflow-hidden rounded-4xl border border-transparent px-5 pt-16 pb-6 text-white sm:px-12 sm:pt-20 sm:pb-8 2xl:max-w-384 dark:border-mist-700">
        <motion.img
          src={BACKGROUND_IMAGE}
          alt=""
          width={2200}
          height={1469}
          loading="lazy"
          className="absolute inset-0 -z-20 size-full object-cover"
          initial={{ scale: 1 }}
          animate={shouldReduceMotion ? undefined : { scale: 1.1 }}
          transition={{
            duration: 28,
            ease: "easeInOut",
            repeat: Infinity,
            repeatType: "reverse",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-b from-green-950/80 via-green-950/65 to-green-950/90 dark:from-mist-950/85 dark:via-mist-950/70 dark:to-mist-950/95"
        />

        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center lg:items-start lg:text-start">
          <p className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide backdrop-blur-sm">
            {CONTENT.eyebrow}
          </p>

          <h2
            id={headingId}
            className="max-w-3xl text-4xl leading-tight font-semibold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl"
          >
            {CONTENT.headingTop}
            <span className="block text-white/75">{CONTENT.headingBottom}</span>
          </h2>

          <p className="max-w-xl text-base text-pretty text-white/90 sm:text-lg">
            {CONTENT.description}
          </p>

          <div className="flex w-full flex-col items-center gap-3 pt-2 sm:w-auto sm:flex-row">
            <Button
              nativeButton={false}
              role="link"
              render={<a href={CONTENT.primaryHref} />}
              size="lg"
              className="h-12 w-full gap-3 rounded-full bg-lime-300 px-8 font-semibold text-emerald-950 hover:bg-lime-200 sm:w-auto dark:bg-lime-300 dark:text-emerald-950"
            >
              {CONTENT.primaryLabel}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<a href={CONTENT.secondaryHref} />}
              variant="outline"
              size="lg"
              className="h-12 w-full rounded-full border-white/40 bg-transparent px-8 font-semibold text-white hover:bg-white/10 hover:text-white sm:w-auto dark:border-white/40 dark:bg-transparent dark:hover:bg-white/10 dark:hover:text-olive-100"
            >
              {CONTENT.secondaryLabel}
            </Button>
          </div>
        </div>

        <DeskCard />

        <ul className="grid grid-cols-1 gap-4 rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur-md sm:grid-cols-3 sm:gap-6 sm:p-6">
          {CONTACT_STATS.map((stat) => (
            <li
              key={stat.id}
              className="flex flex-col gap-1 sm:items-center sm:text-center"
            >
              <span className="text-2xl font-semibold tabular-nums sm:text-3xl">
                {stat.value}
              </span>
              <span className="text-xs text-white/90 sm:text-sm">
                {stat.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export { Contact21 }
