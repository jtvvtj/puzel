import { CandlestickChart } from "@reg/cnippet/candlestick-chart/candlestick-chart";

let precio = 142;
const data = Array.from({ length: 24 }, (_, i) => {
  const r1 = Math.sin(i * 1.7) * 0.5 + Math.cos(i * 0.9) * 0.5;
  const open = precio;
  const close = +(open + r1 * 4 + 0.6).toFixed(2);
  const high = +(Math.max(open, close) + 1.5 + Math.abs(Math.sin(i)) * 2).toFixed(2);
  const low = +(Math.min(open, close) - 1.5 - Math.abs(Math.cos(i)) * 2).toFixed(2);
  precio = close;
  return {
    fecha: `${i + 1} oct`,
    open,
    high,
    low,
    close,
    volumen: Math.round(1_200_000 + Math.abs(r1) * 900_000),
  };
});

export default function CandlestickChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <CandlestickChart
        className="aspect-auto h-72"
        data={data}
        index="fecha"
        valueFormatter={(v) => `${v.toFixed(2)} €`}
        volume="volumen"
      />
    </div>
  );
}
