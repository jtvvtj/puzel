"use client"

// shadcn
import { Card } from "@reg/shadcn/card/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
} from "@reg/shadcn/chart/chart"

// third-party
import { Bar, BarChart, XAxis } from "recharts"

// assets
import { ArrowUp, Clock, Code2, Image, MessageSquare } from "lucide-react"

interface ChartDataPoint {
  day: string
  value: number
  formatted?: string
}

interface WidgetStat {
  id: string
  title: string
  value: string
  change: string
  comparison: string
  icon: typeof MessageSquare
  chartData: ChartDataPoint[]
}

interface StatCardProps {
  stat: WidgetStat
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    payload: ChartDataPoint
  }>
  title?: string
}

function StatTooltip({ active, payload, title }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null

  const data = payload[0].payload

  return (
    <div className="rounded-xl border border-purple-500/35 bg-slate-950/95 px-3 py-1.5 shadow-2xl backdrop-blur-md">
      <p className="text-[11px] font-medium text-slate-400">{data.day}</p>
      <div className="flex items-baseline gap-1.5">
        <span className="text-sm font-bold text-white">
          {data.formatted ?? data.value}
        </span>
        {title && (
          <span className="text-[11px] font-medium text-purple-300/80">
            {title}
          </span>
        )}
      </div>
    </div>
  )
}

const chartConfig = {
  value: {
    label: "Stat",
  },
} satisfies ChartConfig

const stats: WidgetStat[] = [
  {
    id: "total-chats",
    title: "Total Chats",
    value: "248",
    change: "12%",
    comparison: "vs. last 7 days",
    icon: MessageSquare,
    chartData: [
      { day: "Mon", value: 12 },
      { day: "Tue", value: 24 },
      { day: "Wed", value: 18 },
      { day: "Thu", value: 28 },
      { day: "Fri", value: 22 },
      { day: "Sat", value: 38 },
      { day: "Sun", value: 48 },
    ],
  },
  {
    id: "code-generations",
    title: "Code Generations",
    value: "86",
    change: "18%",
    comparison: "vs. last 7 days",
    icon: Code2,
    chartData: [
      { day: "Mon", value: 10 },
      { day: "Tue", value: 20 },
      { day: "Wed", value: 16 },
      { day: "Thu", value: 30 },
      { day: "Fri", value: 26 },
      { day: "Sat", value: 42 },
      { day: "Sun", value: 50 },
    ],
  },
  {
    id: "images-created",
    title: "Images Created",
    value: "42",
    change: "27%",
    comparison: "vs. last 7 days",
    icon: Image,
    chartData: [
      { day: "Mon", value: 14 },
      { day: "Tue", value: 18 },
      { day: "Wed", value: 10 },
      { day: "Thu", value: 28 },
      { day: "Fri", value: 20 },
      { day: "Sat", value: 40 },
      { day: "Sun", value: 46 },
    ],
  },
  {
    id: "active-time",
    title: "Active Time",
    value: "12h 36m",
    change: "15%",
    comparison: "vs. last 7 days",
    icon: Clock,
    chartData: [
      { day: "Mon", value: 12, formatted: "1h 12m" },
      { day: "Tue", value: 24, formatted: "2h 24m" },
      { day: "Wed", value: 18, formatted: "1h 48m" },
      { day: "Thu", value: 28, formatted: "2h 48m" },
      { day: "Fri", value: 22, formatted: "2h 12m" },
      { day: "Sat", value: 38, formatted: "3h 48m" },
      { day: "Sun", value: 48, formatted: "4h 48m" },
    ],
  },
]

function StatCard({ stat }: StatCardProps) {
  const Icon = stat.icon

  return (
    <Card className="group relative mb-0 flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-purple-500/40 bg-slate-950 p-5 shadow-xl transition-all duration-300 hover:border-purple-500/60 hover:shadow-purple-500/10">
      <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-purple-500/15 opacity-40 blur-2xl transition-opacity duration-300 group-hover:opacity-80" />

      <div className="relative z-10 flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-600/35 p-2 text-purple-200 shadow-md shadow-purple-950/50 transition-transform duration-300 group-hover:scale-105">
          <Icon aria-hidden="true" className="size-5" />
        </div>
        <span className="text-sm font-semibold text-slate-300">
          {stat.title}
        </span>
      </div>

      <div className="relative z-10 flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-1.5">
          <span className="text-2xl font-bold tracking-tight whitespace-nowrap text-white">
            {stat.value}
          </span>
          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-400">
            <ArrowUp aria-hidden="true" className="size-3.5 stroke-[2.5]" />
            <span>{stat.change}</span>
          </div>
        </div>
        <span className="text-xs font-normal text-slate-400">
          {stat.comparison}
        </span>
      </div>

      <div className="relative h-16 w-full">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-full w-full"
        >
          <BarChart
            data={stat.chartData}
            margin={{ top: 8, right: 2, left: 2, bottom: 0 }}
            barCategoryGap="18%"
          >
            <defs>
              <linearGradient
                id={`bar-gradient-${stat.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="var(--color-purple-400)"
                  stopOpacity={0.9}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-purple-700)"
                  stopOpacity={0.35}
                />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" hide />
            <ChartTooltip
              cursor={false}
              content={<StatTooltip title={stat.title} />}
            />
            <Bar
              dataKey="value"
              fill={`url(#bar-gradient-${stat.id})`}
              radius={[4, 4, 1, 1]}
              maxBarSize={16}
            />
          </BarChart>
        </ChartContainer>
      </div>
    </Card>
  )
}

//  ------------------------------ | WIDGETS 19 | ------------------------------  //

export default function Widgets19() {
  return (
    <section className="w-full">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </div>
    </section>
  )
}

export { Widgets19 }
