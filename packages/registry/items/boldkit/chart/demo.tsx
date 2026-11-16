import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@reg/boldkit/chart/chart'

const data = [
  { mes: 'Ene', web: 186, movil: 80 },
  { mes: 'Feb', web: 305, movil: 200 },
  { mes: 'Mar', web: 237, movil: 120 },
  { mes: 'Abr', web: 173, movil: 190 },
  { mes: 'May', web: 209, movil: 130 },
  { mes: 'Jun', web: 214, movil: 140 },
]

const config: ChartConfig = {
  web: { label: 'Web', color: 'hsl(var(--chart-1))' },
  movil: { label: 'Móvil', color: 'hsl(var(--chart-2))' },
}

export default function Demo() {
  return (
    <div className="w-[460px]">
      <ChartContainer config={config} className="h-[260px] w-full" aria-label="Visitas por mes, web y móvil">
        <BarChart data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="web" fill="var(--color-web)" />
          <Bar dataKey="movil" fill="var(--color-movil)" />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
