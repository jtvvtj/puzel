import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@reg/watermelon/chart/chart';

const data = [
  { mes: 'Ene', web: 186, movil: 80 },
  { mes: 'Feb', web: 305, movil: 200 },
  { mes: 'Mar', web: 237, movil: 120 },
  { mes: 'Abr', web: 173, movil: 190 },
  { mes: 'May', web: 209, movil: 130 },
  { mes: 'Jun', web: 264, movil: 160 },
];

const config = {
  web: { label: 'Web', color: '#2563eb' },
  movil: { label: 'Móvil', color: '#60a5fa' },
} satisfies ChartConfig;

export default function Demo() {
  return (
    <ChartContainer config={config} className="min-h-[220px] w-[420px]">
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="web" fill="var(--color-web)" radius={4} />
        <Bar dataKey="movil" fill="var(--color-movil)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
