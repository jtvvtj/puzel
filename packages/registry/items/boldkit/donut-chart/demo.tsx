import { DonutChart, DonutChartCenter } from '@reg/boldkit/donut-chart/donut-chart'
import type { ChartConfig } from '@reg/boldkit/chart/chart'

const data = [
  { name: 'directo', value: 420 },
  { name: 'organico', value: 310 },
  { name: 'redes', value: 180 },
  { name: 'email', value: 90 },
]

const config: ChartConfig = {
  directo: { label: 'Directo', color: 'hsl(var(--chart-1))' },
  organico: { label: 'Orgánico', color: 'hsl(var(--chart-2))' },
  redes: { label: 'Redes sociales', color: 'hsl(var(--chart-3))' },
  email: { label: 'Email', color: 'hsl(var(--chart-4))' },
}

export default function Demo() {
  return (
    <div className="w-[320px]">
      <DonutChart data={data} config={config} centerContent={<DonutChartCenter value="1.000" label="Visitas" />} />
    </div>
  )
}
