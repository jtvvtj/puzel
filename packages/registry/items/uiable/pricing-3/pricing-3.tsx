// shadcn
import { Button } from "@reg/shadcn/button/button"

// third-party
import { cn } from "@reg/lib/utils"

// assets
import { Check } from "lucide-react"

const defaultPlans = [
  {
    recommended: false,
    title: "Basic plan",
    description:
      "Ideal for individuals and small businesses with basic data needs.",
    active: false,
    price: 19,
    features: [
      "Access to basic feature",
      "Basic reporting & analytics",
      "Up to 10 individual users",
      "5 GB individual data users",
      "100 visitor",
    ],
    about:
      "*Get started with our Basic Plan for essential data needs. Perfect for individuals and small businesses looking for reliable data solutions.",
    exploreLink: "Best for individuals",
  },
  {
    recommended: true,
    title: "Pro plan",
    description:
      "Designed for growing businesses and teams with moderate data requirements.",
    active: true,
    price: 49,
    features: [
      "Access to basic feature",
      "Basic reporting & analytics",
      "Up to 100 individual users",
      "15 GB individual data users",
      "1,000 visitor",
    ],
    about:
      "*Great for teams and growing businesses. Get more features, higher limits, and priority support to help you do more, faster.",
    exploreLink: "Designed for growing businesses",
  },
  {
    recommended: false,
    title: "Enterprise plan",
    description:
      "Tailored for large enterprise with high-volume data needs and specialized requirements.",
    active: false,
    price: 99,
    features: [
      "Access to basic feature",
      "Basic reporting & analytics",
      "Up to 1k individual users",
      "40 GB individual data users",
      "10,000 visitor",
    ],
    about:
      "*For large enterprise with high-volume data needs and specialized requirements, our Enterprise Plan offers unlimited data usage and 24/7 dedicated support.",
    exploreLink: "Tailored for large enterprise",
  },
]

// constants
const themes = {
  light: {
    section: "relative bg-slate-100 py-24 sm:py-32 dark:bg-slate-900",
    stack: "flex flex-col items-center gap-5 sm:gap-12",
    title: "text-lg font-medium text-slate-800 sm:text-3xl dark:text-slate-50",
    description: "max-w-150 text-slate-600 dark:text-slate-100",
    panel: "overflow-hidden rounded-lg bg-card shadow-[0_0_40px_8px_#8e998738]",
    planTitle: "text-slate-800 dark:text-slate-50",
    planMuted: "text-slate-600 dark:text-slate-400",
    priceMuted: "text-slate-600 dark:text-slate-400",
    price: "text-slate-800 dark:text-slate-50",
    checkActive: "bg-white text-cyan-500",
    checkIdle: "bg-cyan-500 text-white",
    planText: "text-slate-800 dark:text-slate-100",
    planButton:
      "w-full rounded-full border-0 border-b-2 shadow-[0_8px_10px_-2px_#8f8f8f6b] hover:translate-y-1 hover:opacity-90 ",
    planButtonIdle: "border-b-cyan-700 bg-cyan-500 text-white",
    planCard: "",
    planCardRecommended: "bg-cyan-500",
    planCardDefault: "bg-card",
    planBodyRecommended: "",
  },
  dark: {
    section:
      "relative overflow-hidden bg-slate-100 py-24 sm:py-32 dark:bg-slate-800",
    stack: "flex flex-col items-center gap-5 sm:gap-16",
    title: "text-lg font-medium text-slate-900 sm:text-3xl dark:text-slate-100",
    description: "max-w-150 text-slate-700 dark:text-slate-300",
    panel: "rounded-2xl bg-slate-900 shadow-[0_0_40px_8px_#8e998738]",
    planTitle: "dark text-slate-100",
    planMuted: "text-slate-300",
    priceMuted: "text-slate-400",
    price: "text-slate-50",
    checkActive: "bg-white/10 text-white",
    checkIdle: "bg-pink-500/10 text-pink-500",
    planText: "text-slate-300",
    planButton:
      "w-full rounded-full border-0 border-b-2 hover:translate-y-1 hover:opacity-90 ",
    planButtonIdle: "border-b-pink-700 bg-pink-500 text-white",
    planCard: "rounded-2xl",
    planCardRecommended: "bg-pink-500 lg:-my-10",
    planCardDefault: "bg-slate-900",
    planBodyRecommended: "lg:py-20",
  },
}

// types
interface Pricing3Props {
  plans?: Array<(typeof defaultPlans)[number]>
  /** "light" = cyan accent on card surfaces, "dark" = pink accent on slate-900 cards with a raised recommended plan */
  theme?: "light" | "dark"
}

//  ------------------------------ | PRICING 3 | ------------------------------  //

export default function Pricing3({ plans = defaultPlans, theme = "light" }: Pricing3Props) {
  const t = themes[theme]
  return (
    <section className={t.section}>
      <div className="relative z-30 container mx-auto px-6 lg:px-8">
        <div className={t.stack}>
          <div className="flex flex-col items-center gap-4 text-center sm:gap-6">
            <h2 className={t.title}>
              Our pricing that’s simple with no hidden fees
            </h2>
            <p className={t.description}>
              Get started with affordable plans that include everything you
              need. No hidden fees, no complicated terms—just clear and honest
              pricing.
            </p>
          </div>

          <div className={t.panel}>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {plans.map((plan, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "relative w-full overflow-hidden",
                    t.planCard,
                    plan.recommended ? t.planCardRecommended : t.planCardDefault
                  )}
                >
                  <div className="relative flex flex-col">
                    <div
                      className={cn(
                        "flex flex-col gap-4 p-6 sm:gap-8 md:p-10",
                        plan.recommended && t.planBodyRecommended
                      )}
                    >
                      <div className="flex flex-col gap-3">
                        <div
                          className={`text-lg font-medium sm:text-3xl ${plan.recommended ? "text-white" : t.planTitle} `}
                        >
                          {plan.title}
                        </div>
                        <p
                          className={`text-base ${plan.recommended ? "text-white/90" : t.planMuted}`}
                        >
                          {plan.description}
                        </p>
                      </div>
                      <div
                        className={`flex items-baseline gap-0.5 ${plan.recommended ? "text-white/90" : t.priceMuted}`}
                      >
                        <span
                          className={`inline-block text-4xl font-semibold ${plan.recommended ? "text-white" : t.price}`}
                        >
                          ${plan.price}
                        </span>
                        <span className="text-base">/month</span>
                      </div>
                      <div className="flex flex-col gap-4">
                        {plan.features.map((feature, idx) => (
                          <div
                            key={idx}
                            className="flex flex-row gap-3 sm:items-center"
                          >
                            <div
                              className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full transition-all ${plan.recommended ? t.checkActive : t.checkIdle}`}
                            >
                              <Check className="size-4" />
                            </div>

                            <p
                              className={`grow text-base leading-none ${plan.recommended ? "text-white" : t.planText}`}
                            >
                              {feature}
                            </p>
                          </div>
                        ))}
                      </div>

                      <p
                        className={`text-base ${plan.recommended ? "text-white/90" : t.planMuted}`}
                      >
                        {plan.about}
                      </p>
                      <Button
                        size="lg"
                        className={
                          t.planButton +
                          (plan.recommended
                            ? "border-b-slate-200 bg-white text-slate-800"
                            : t.planButtonIdle)
                        }
                      >
                        {plan.exploreLink}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Pricing3 }
