import { Histogram } from "@reg/cnippet/histogram/histogram";

// Tiempos de respuesta (ms) simulados con una distribución sesgada, deterministas.
const values = Array.from({ length: 400 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  const u = a - Math.floor(a);
  const v = b - Math.floor(b);
  return Math.round(120 + 60 * (u + v) + 140 * u * u * v);
});

export default function HistogramDemo() {
  return (
    <div className="w-full max-w-xl">
      <Histogram
        bins={16}
        className="aspect-auto h-64"
        label="Peticiones"
        valueFormatter={(v) => `${Math.round(v)} ms`}
        values={values}
      />
    </div>
  );
}
