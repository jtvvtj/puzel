import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@reg/cnippet/chart/chart";

const data = [
  { mes: "Ene", escritorio: 186, movil: 80 },
  { mes: "Feb", escritorio: 305, movil: 200 },
  { mes: "Mar", escritorio: 237, movil: 120 },
  { mes: "Abr", escritorio: 173, movil: 190 },
  { mes: "May", escritorio: 209, movil: 130 },
  { mes: "Jun", escritorio: 264, movil: 240 },
];

const config = {
  escritorio: { color: "var(--chart-1)", label: "Escritorio" },
  movil: { color: "var(--chart-2)", label: "Móvil" },
} satisfies ChartConfig;

export default function ChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <ChartContainer className="aspect-auto h-72 w-full" config={config}>
        <AreaChart accessibilityLayer data={data} margin={{ left: 12, right: 12 }}>
          <CartesianGrid vertical={false} />
          <XAxis axisLine={false} dataKey="mes" tickLine={false} tickMargin={8} />
          <ChartTooltip content={<ChartTooltipContent indicator="dot" />} cursor={false} />
          <Area
            dataKey="movil"
            fill="var(--color-movil)"
            fillOpacity={0.4}
            stackId="a"
            stroke="var(--color-movil)"
            type="natural"
          />
          <Area
            dataKey="escritorio"
            fill="var(--color-escritorio)"
            fillOpacity={0.4}
            stackId="a"
            stroke="var(--color-escritorio)"
            type="natural"
          />
          <ChartLegend content={<ChartLegendContent />} />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}
