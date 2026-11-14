"use client"

import { type ReactNode, useId, useState, type FormEvent } from "react"

// shadcn
import { Button } from "@reg/shadcn/button/button"
import { Card } from "@reg/shadcn/card/card"
import { Field, FieldLabel, FieldLegend, FieldSet } from "@reg/shadcn/field/field"
import { Input } from "@reg/shadcn/input/input"
import { RadioGroup, RadioGroupItem } from "@reg/shadcn/radio-group/radio-group"
import { Textarea } from "@reg/shadcn/textarea/textarea"

// third-party
import { motion, useReducedMotion } from "motion/react"

// assets
import {
  Briefcase,
  CheckCircle2,
  Clock,
  CreditCard,
  Mail,
  MessageCircle,
  Newspaper,
  Phone,
  UserCircle,
} from "lucide-react"

// ------------------------------ | TYPES | ------------------------------ //

interface ContactMethod {
  icon: typeof Mail
  label: string
  value: string
}

interface Topic {
  id: string
  icon: typeof Briefcase
  label: string
}

interface QuickAnswer {
  question: string
  answer: string
}

interface TopicTileProps {
  topic: Topic
}

// ------------------------------ | CONSTANTS | ------------------------------ //

const CONTACT_METHODS: ContactMethod[] = [
  { icon: Mail, label: "Email", value: "support@fenvo.com" },
  { icon: Phone, label: "Phone", value: "+1 (800) 555-0142" },
  { icon: MessageCircle, label: "Live chat", value: "Mon–Fri, 6am–8pm PT" },
]

const TOPICS: Topic[] = [
  { id: "account", icon: UserCircle, label: "Account" },
  { id: "billing", icon: CreditCard, label: "Billing" },
  { id: "press", icon: Newspaper, label: "Press" },
  { id: "partnerships", icon: Briefcase, label: "Partnerships" },
]

const QUICK_ANSWERS: QuickAnswer[] = [
  {
    question: "How fast is a reply?",
    answer: "Under 4 hours during business hours, same day otherwise.",
  },
  {
    question: "Rolling over an old 401(k)?",
    answer: 'Pick "Account" above — a dedicated rollover specialist assists.',
  },
]

// ------------------------------ | HELPERS | ------------------------------ //

function ContactMethodRow({
  icon: Icon,
  label,
  value,
  index,
}: ContactMethod & { index: number }) {
  return (
    <Reveal
      x={24}
      y={0}
      delay={0.25 + index * 0.1}
      className="group flex items-center gap-3"
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime-300/50 text-green-950 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 dark:bg-lime-300/10 dark:text-lime-300">
        <Icon aria-hidden="true" className="size-5" />
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-wider text-olive-700 uppercase dark:text-olive-300">
          {label}
        </span>
        <span className="text-sm font-semibold text-emerald-950 dark:text-olive-100">
          {value}
        </span>
      </div>
    </Reveal>
  )
}

function TopicTile({ topic }: TopicTileProps) {
  return (
    <label className="relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-taupe-200 bg-white px-3 py-4 text-center text-olive-700 transition-colors hover:border-lime-500 hover:text-emerald-950 has-focus-visible:ring-3 has-focus-visible:ring-lime-400/50 has-data-checked:border-lime-300 has-data-checked:bg-lime-300 has-data-checked:text-emerald-950 has-data-checked:hover:bg-lime-200 has-data-checked:hover:text-emerald-950 dark:border-mist-700 dark:bg-mist-900 dark:text-olive-300 dark:hover:border-lime-400 dark:hover:text-olive-100 dark:has-focus-visible:ring-lime-300/50 dark:has-data-checked:border-lime-300 dark:has-data-checked:bg-lime-300 dark:has-data-checked:text-emerald-950 dark:has-data-checked:hover:bg-lime-200 dark:has-data-checked:hover:text-emerald-950">
      <RadioGroupItem
        value={topic.id}
        aria-label={topic.label}
        className="absolute inset-0 aspect-auto size-full cursor-pointer rounded-2xl border-0 opacity-0 after:hidden"
      />
      <topic.icon aria-hidden="true" className="size-5" />
      <span className="text-xs font-semibold">{topic.label}</span>
    </label>
  )
}

// ------------------------------ | REVEAL | ------------------------------ //

type RevealTag = "div" | "header" | "li" | "p" | "span" | "ul"

interface RevealProps {
  children: ReactNode
  as?: RevealTag
  delay?: number
  x?: number
  y?: number
  scale?: number
  className?: string
}

const REVEAL_TAGS = {
  div: motion.div,
  header: motion.header,
  li: motion.li,
  p: motion.p,
  span: motion.span,
  ul: motion.ul,
}

function Reveal({
  children,
  as = "div",
  delay = 0,
  x = 0,
  y = 24,
  scale = 1,
  className,
}: RevealProps) {
  const shouldReduceMotion = useReducedMotion()
  const Tag = REVEAL_TAGS[as]

  return (
    <Tag
      initial={shouldReduceMotion ? false : { opacity: 0, x, y, scale }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </Tag>
  )
}

// ------------------------------ | CONTACT 10 | ------------------------------ //

export default function Contact10() {
  const headingId = useId()
  const nameId = useId()
  const emailId = useId()
  const messageId = useId()

  const [isSubmitted, setIsSubmitted] = useState(false)
  const [activeTopic, setActiveTopic] = useState("account")
  const shouldReduceMotion = useReducedMotion()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSubmitted(true)
  }

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-x-clip bg-stone-50 pt-32 pb-16 sm:pt-40 sm:pb-24 dark:bg-mist-950"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal x={-32} y={0} className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-xs font-semibold tracking-widest text-green-950 uppercase dark:text-lime-300">
                Direct Client Desk
              </span>
              <h2
                id={headingId}
                className="text-3xl font-medium tracking-tight text-emerald-950 sm:text-4xl lg:text-5xl dark:text-olive-100"
              >
                Talk to an actual person
              </h2>
              <p className="text-base leading-relaxed text-olive-700 dark:text-olive-300">
                Account inquiry, transfer assistance, press, or partnership idea
                — your note routes straight to our fiduciary advisory staff,
                never an automated ticket queue.
              </p>
            </div>

            {isSubmitted ? (
              <motion.div
                role="status"
                initial={
                  shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="flex flex-col items-start gap-3 rounded-3xl border border-lime-400/50 bg-lime-300/25 p-6 dark:border-lime-400/20 dark:bg-lime-300/5"
              >
                <CheckCircle2
                  aria-hidden="true"
                  className="size-8 text-green-950 dark:text-lime-300"
                />
                <p className="text-lg font-medium text-emerald-950 dark:text-olive-100">
                  Message delivered — thank you.
                </p>
                <p className="text-sm text-olive-700 dark:text-olive-300">
                  A licensed team member will respond directly within 4 business
                  hours.
                </p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field>
                    <FieldLabel
                      htmlFor={nameId}
                      className="font-medium text-emerald-950 dark:text-olive-100"
                    >
                      Full name
                    </FieldLabel>
                    <Input
                      id={nameId}
                      required
                      autoComplete="name"
                      placeholder="Jordan Lee"
                      className="h-11 rounded-xl border-taupe-200 bg-white focus:border-lime-500 dark:border-mist-700 dark:bg-mist-900 dark:focus:border-lime-300"
                    />
                  </Field>
                  <Field>
                    <FieldLabel
                      htmlFor={emailId}
                      className="font-medium text-emerald-950 dark:text-olive-100"
                    >
                      Email address
                    </FieldLabel>
                    <Input
                      id={emailId}
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="jordan@example.com"
                      className="h-11 rounded-xl border-taupe-200 bg-white focus:border-lime-500 dark:border-mist-700 dark:bg-mist-900 dark:focus:border-lime-300"
                    />
                  </Field>
                </div>

                <FieldSet className="gap-2 border-0 p-0">
                  <FieldLegend
                    variant="label"
                    className="mb-0 font-medium text-emerald-950 dark:text-olive-100"
                  >
                    Topic
                  </FieldLegend>
                  <RadioGroup
                    value={activeTopic}
                    onValueChange={(value) => setActiveTopic(String(value))}
                    className="grid-cols-2 gap-2 pt-1 sm:grid-cols-4"
                  >
                    {TOPICS.map((topic) => (
                      <TopicTile key={topic.id} topic={topic} />
                    ))}
                  </RadioGroup>
                </FieldSet>

                <Field>
                  <FieldLabel
                    htmlFor={messageId}
                    className="font-medium text-emerald-950 dark:text-olive-100"
                  >
                    Your message
                  </FieldLabel>
                  <Textarea
                    id={messageId}
                    required
                    rows={5}
                    placeholder="How can we assist with your wealth goals?"
                    className="rounded-2xl border-taupe-200 bg-white p-4 focus:border-lime-500 dark:border-mist-700 dark:bg-mist-900 dark:focus:border-lime-300"
                  />
                </Field>

                <Button
                  type="submit"
                  className="h-12 w-full rounded-full bg-lime-300 text-sm font-semibold text-emerald-950 dark:bg-lime-300"
                >
                  Send Message
                </Button>
              </form>
            )}
          </Reveal>

          <Reveal
            x={32}
            y={0}
            delay={0.15}
            className="flex min-w-0 flex-col gap-6"
          >
            <Card className="mb-0 flex flex-col gap-6 rounded-3xl border border-taupe-200 bg-white p-8 shadow-xs sm:p-10 dark:border-mist-700 dark:bg-mist-900">
              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-medium text-emerald-950 dark:text-olive-100">
                  Fenvo Headquarters
                </h3>
                <address className="text-sm leading-relaxed text-olive-700 not-italic dark:text-olive-300">
                  548 Market Street, Suite 2100
                  <br />
                  Austin, TX 78701
                </address>
              </div>

              <div className="flex flex-col gap-4">
                {CONTACT_METHODS.map((method, index) => (
                  <ContactMethodRow
                    key={method.label}
                    {...method}
                    index={index}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl bg-lime-300/50 px-4 py-3 text-xs font-semibold text-green-950 dark:bg-lime-300/10 dark:text-lime-300">
                <Clock aria-hidden="true" className="size-4 shrink-0" />
                <span>Average client response time: under 4 hours</span>
              </div>

              <div className="flex flex-col gap-3.5 border-t border-taupe-200 pt-5 dark:border-mist-700">
                {QUICK_ANSWERS.map((item) => (
                  <div key={item.question} className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-emerald-950 dark:text-olive-100">
                      {item.question}
                    </span>
                    <span className="text-xs text-olive-700 dark:text-olive-300">
                      {item.answer}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export { Contact10 }
