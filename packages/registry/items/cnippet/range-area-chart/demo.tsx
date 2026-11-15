import { RangeAreaChart } from "@reg/cnippet/range-area-chart/range-area-chart";

const data = [
  { mes: "Ene", min: 4, max: 13, media: 8 },
  { mes: "Feb", min: 5, max: 15, media: 10 },
  { mes: "Mar", min: 7, max: 18, media: 12 },
  { mes: "Abr", min: 9, max: 20, media: 14 },
  { mes: "May", min: 12, max: 25, media: 18 },
  { mes: "Jun", min: 16, max: 30, media: 23 },
  { mes: "Jul", min: 19, max: 33, media: 26 },
  { mes: "Ago", min: 19, max: 32, media: 25 },
  { mes: "Sep", min: 16, max: 28, media: 22 },
  { mes: "Oct", min: 12, max: 22, media: 17 },
  { mes: "Nov", min: 7, max: 16, media: 11 },
  { mes: "Dic", min: 4, max: 13, media: 8 },
];

export default function RangeAreaChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <RangeAreaChart
        className="aspect-auto h-64"
        data={data}
        index="mes"
        label="Rango de temperatura"
        maxKey="max"
        midKey="media"
        midLabel="Media"
        minKey="min"
        valueFormatter={(v) => `${v} °C`}
      />
    </div>
  );
}
