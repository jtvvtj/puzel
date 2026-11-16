import { useId } from "react"

// shadcn
import { Badge } from "@reg/shadcn/badge/badge"

// assets
import { Calendar, Globe, Users, type LucideIcon } from "lucide-react"

interface CompanyFact {
  icon: LucideIcon
  value: string
  label: string
}

interface FactCardProps {
  fact: CompanyFact
}

const CONTENT = {
  badge: "About Taskora AI",
  headlineLead: "Your calendar should work",
  headlineAccent: "for you, not the other way around.",
  description:
    "Taskora AI started with a simple frustration: smart people spending hours every week deciding what to do next. We build software that makes that decision, so you can get on with the work.",
  factsLabel: "Taskora AI at a glance",
}

const FACTS: CompanyFact[] = [
  { icon: Calendar, value: "2022", label: "Founded in San Francisco" },
  { icon: Users, value: "48", label: "People across 14 countries" },
  { icon: Globe, value: "12K", label: "Teams planning with us" },
]

function FactCard({ fact }: FactCardProps) {
  const Icon = fact.icon

  return (
    <li className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <span className="text-3xl font-bold tracking-tight text-foreground">
          {fact.value}
        </span>
        <span className="text-sm text-muted-foreground">{fact.label}</span>
      </div>
    </li>
  )
}

//  ------------------------------ | CONTENT 16 | ------------------------------  //

export default function Content16() {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="relative overflow-hidden bg-background py-16 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -start-24 top-0 size-120 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-5 lg:items-stretch lg:gap-16 lg:px-8">
        <div className="flex flex-col items-center gap-6 text-center lg:col-span-3 lg:items-start lg:text-start">
          <Badge className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
            {CONTENT.badge}
          </Badge>
          <h1
            id={headingId}
            className="text-3xl leading-tight font-bold tracking-tight text-balance text-foreground sm:text-4xl md:text-5xl lg:text-4xl xl:text-5xl"
          >
            <span className="sm:block">{CONTENT.headlineLead}</span>{" "}
            <span className="text-primary sm:block">
              {CONTENT.headlineAccent}
            </span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {CONTENT.description}
          </p>
        </div>
        <ul
          aria-label={CONTENT.factsLabel}
          className="flex flex-col gap-4 lg:col-span-2 lg:justify-between"
        >
          {FACTS.map((fact) => (
            <FactCard key={fact.label} fact={fact} />
          ))}
        </ul>
      </div>
    </section>
  )
}

export { Content16 }
