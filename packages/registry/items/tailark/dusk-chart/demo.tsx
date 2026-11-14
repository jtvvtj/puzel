import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from './chart'

const data = [
  { mes: 'Ene', visitas: 186, registros: 80 },
  { mes: 'Feb', visitas: 305, registros: 200 },
  { mes: 'Mar', visitas: 237, registros: 120 },
  { mes: 'Abr', visitas: 173, registros: 190 },
  { mes: 'May', visitas: 209, registros: 130 },
  { mes: 'Jun', visitas: 264, registros: 140 },
]
const config = {
  visitas: { label: 'Visitas', color: 'var(--color-primary, #6366f1)' },
  registros: { label: 'Registros', color: 'var(--color-muted-foreground, #a1a1aa)' },
} satisfies ChartConfig

export default function Demo() {
  return (
    <div className="w-full max-w-xl p-6">
      <ChartContainer config={config} className="h-64 w-full">
        <BarChart data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="mes" tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="visitas" fill="var(--color-visitas)" radius={4} />
          <Bar dataKey="registros" fill="var(--color-registros)" radius={4} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
