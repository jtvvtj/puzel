// third-party
import { cn } from "@reg/lib/utils"

// assets
import { Cpu, Link, Rocket, TrendingUp } from "lucide-react"

// constants
const steps = [
  {
    title: "1. Connect Data",
    subtitle: "Integrate Sources",
    tintClass: "bg-pink-500/10 text-pink-500",
    solidClass: "bg-pink-500",
    icon: Link,
    description:
      "Seamlessly connect your existing databases, cloud services, and APIs in minutes with our native 1-click connectors.",
  },
  {
    title: "2. Build Workflows",
    subtitle: "Automate Processes",
    tintClass: "bg-cyan-500/10 text-cyan-500",
    solidClass: "bg-cyan-500",
    icon: Cpu,
    description:
      "Set up automated triggers, sync rules, and data pipelines to run background jobs without writing any complex code.",
  },
  {
    title: "3. Monitor & Analyze",
    subtitle: "Real-Time Insights",
    tintClass: "bg-lime-500/10 text-lime-500",
    solidClass: "bg-lime-500",
    icon: TrendingUp,
    description:
      "Visualize your execution logs, track system metrics, and view real-time data streams via interactive live dashboards.",
  },
  {
    title: "4. Collaborate & Scale",
    subtitle: "Team Growth",
    tintClass: "bg-amber-500/10 text-amber-500",
    solidClass: "bg-amber-500",
    icon: Rocket,
    description:
      "Invite teammates to shared workspaces, securely export reports, and let our auto-scaling handle your heavy workloads.",
  },
]

const themes = {
  light: {
    section: "py-24 sm:py-32",
    eyebrow:
      "text-sm font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500",
    heading:
      "text-lg font-medium text-slate-800 sm:text-3xl dark:text-slate-50",
    intro: "max-w-150 text-slate-600 dark:text-slate-100",
    connector:
      "absolute bg-slate-100 max-xl:left-2/4 max-xl:h-[calc(100%+40px)] max-xl:w-0.5 xl:-inset-x-10 xl:top-2/4 xl:h-0.5 dark:bg-slate-800",
    markerBox: "relative size-12 rounded-xl md:size-14 ",
    icon: "size-5 stroke-2 md:size-7",
    stepTitle:
      "text-lg font-medium text-slate-800 sm:text-xl dark:text-slate-50",
    stepSubtitle:
      "text-sm font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500",
    stepText: "text-base text-slate-500",
  },
  dark: {
    section: "bg-slate-900 py-24 sm:py-32",
    eyebrow: "text-sm font-medium tracking-wider text-slate-500 uppercase",
    heading: "text-lg font-medium text-slate-100 sm:text-3xl",
    intro: "max-w-150 text-slate-300",
    connector:
      "absolute border-dashed border-slate-700 max-xl:left-2/4 max-xl:h-[calc(100%+40px)] max-xl:w-0.5 max-xl:border-l-2 xl:top-2/4 xl:-right-16 xl:left-0 xl:h-0.5 xl:border-t-2",
    markerBox:
      "relative size-12 rounded-full border-3 border-slate-900 md:size-14 ",
    icon: "size-5 stroke-2 text-white md:size-7",
    stepTitle: "text-lg font-medium text-slate-100 sm:text-xl",
    stepSubtitle:
      "text-sm font-semibold tracking-wider text-slate-500 uppercase",
    stepText: "text-base text-slate-300",
  },
}

// types
interface Process1Props {
  /** "light" = tinted icon tiles on a solid connector, "dark" = solid ringed markers on a dashed connector over slate-900 */
  theme?: "light" | "dark"
  /** "text" = small uppercase label, "pill" = outlined orange pill */
  eyebrowStyle?: "text" | "pill"
  /** "icon" = step icon, "number" = 01, 02 … on a solid tile */
  marker?: "icon" | "number"
  /** Alignment of each step on wide screens */
  align?: "center" | "start"
  steps?: typeof steps
}

//  ------------------------------ | PROCESS 1 | ------------------------------  //

export default function Process1({
  theme = "light",
  eyebrowStyle = "text",
  marker = "icon",
  align = "center",
  steps: items = steps,
}: Process1Props) {
  const t = themes[theme]
  const centered = align === "center"
  const solid = theme === "dark" || marker === "number"

  return (
    <section className={t.section}>
      <div className="relative z-30 container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-5 sm:gap-12">
          <div className="flex flex-col items-center gap-4 text-center sm:gap-6">
            <div className="flex flex-col items-center gap-1 text-center">
              {eyebrowStyle === "pill" ? (
                <div className="rounded-full border border-orange-500 bg-orange-500/5 px-3.5 py-1.5 text-orange-500">
                  <span className="text-md font-semibold">SaaS Workflow</span>
                </div>
              ) : (
                <span className={t.eyebrow}>SaaS Workflow</span>
              )}
              <h2 className={t.heading}>How It Works</h2>
            </div>
            <p className={t.intro}>
              Discover how simple it is to integrate, configure, monitor, and
              scale your business operations with our next-generation SaaS
              platform.
            </p>
          </div>
          <div className="relative grid grid-cols-12 gap-0 overflow-hidden">
            {items.map((step, idx) => {
              const colorClass = solid ? step.solidClass : step.tintClass

              return (
                <div key={idx} className="col-span-12 xl:col-span-3">
                  <div className="group relative rounded-lg p-4 xl:p-8">
                    <div
                      className={cn(
                        "flex flex-row gap-4 md:gap-6 xl:flex-col",
                        centered && "xl:items-center xl:text-center"
                      )}
                    >
                      <div className="relative xl:w-full">
                        <div className={t.connector}></div>
                        <div
                          className={
                            theme === "dark"
                              ? "relative z-20 mx-auto inline-flex rounded-full p-0.5 " +
                                colorClass
                              : "relative z-20 mx-auto inline-flex bg-card"
                          }
                        >
                          <div
                            className={
                              t.markerBox +
                              colorClass +
                              " flex items-center justify-center transition-all duration-300 ease-in-out"
                            }
                          >
                            {marker === "number" ? (
                              <span className="text-base font-semibold text-white md:text-xl">
                                0{idx + 1}
                              </span>
                            ) : (
                              <step.icon className={t.icon} />
                            )}
                          </div>
                        </div>
                      </div>
                      <div
                        className={cn(
                          "flex flex-col gap-4 xl:gap-6",
                          centered && "xl:items-center xl:text-center"
                        )}
                      >
                        <div
                          className={cn(
                            "flex flex-col gap-2",
                            centered && "xl:items-center"
                          )}
                        >
                          <h2 className={t.stepTitle}>{step.title}</h2>
                          <p className={t.stepSubtitle}>{step.subtitle}</p>
                        </div>
                        <p className={t.stepText}>{step.description}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Process1 }
