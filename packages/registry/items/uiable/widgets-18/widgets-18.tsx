// shadcn
import { Badge } from "@reg/shadcn/badge/badge"
import { Button } from "@reg/shadcn/button/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@reg/shadcn/card/card"

// assets
import { Check, Crown } from "lucide-react"

const planFeatures = [
  "Access to all AI models",
  "Higher usage limits",
  "Priority support",
  "Advanced integrations",
]

function PlanFeatureItem({ feature }: { feature: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-purple-500/20 text-purple-300">
        <Check className="size-3 stroke-3" />
      </div>
      <span className="text-xs font-medium text-purple-200/90 sm:text-sm">
        {feature}
      </span>
    </div>
  )
}

//  ------------------------------ | WIDGETS 18 | ------------------------------  //

export default function Widgets18() {
  return (
    <section className="flex h-full w-full items-stretch justify-center">
      <Card className="relative mb-0 flex h-full w-full flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-purple-500/40 bg-slate-950 p-6 shadow-2xl transition-all duration-300 hover:border-purple-500/60">
        <CardHeader className="flex flex-col gap-3.5 border-none p-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-600/35 text-purple-200 shadow-md shadow-purple-950/50">
                <Crown className="size-4.5" />
              </div>
              <CardTitle className="text-lg font-bold tracking-tight text-white sm:text-xl">
                Your Plan
              </CardTitle>
            </div>

            <Badge
              variant="outline"
              className="rounded-full border border-purple-400/40 bg-purple-400/25 font-semibold text-purple-200 shadow-sm backdrop-blur-sm"
            >
              <Crown className="size-3 fill-purple-400 text-purple-400" />
              Pro Plan
            </Badge>
          </div>

          <CardDescription className="text-xs leading-relaxed font-normal text-slate-400 sm:text-sm">
            You&apos;re on the Pro plan with full access to all features.
          </CardDescription>

          <Button className="h-10 w-full rounded-2xl bg-linear-to-r from-purple-600 via-indigo-600 to-purple-600 px-5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition-all duration-300 hover:from-purple-500 hover:to-indigo-500 hover:shadow-purple-500/40 active:scale-[0.99]">
            Manage Plan
          </Button>
        </CardHeader>

        <CardContent className="flex flex-col gap-2.5 p-0">
          {planFeatures.map((feature) => (
            <PlanFeatureItem key={feature} feature={feature} />
          ))}
        </CardContent>
      </Card>
    </section>
  )
}

export { Widgets18 }
