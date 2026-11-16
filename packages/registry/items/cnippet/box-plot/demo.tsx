import { BoxPlot } from "@reg/cnippet/box-plot/box-plot";

const data = [
  { region: "Norte", tiempos: [12, 15, 18, 20, 22, 25, 27, 31, 36, 44] },
  { region: "Sur", tiempos: [8, 10, 11, 13, 14, 16, 18, 21, 24, 29] },
  { region: "Este", tiempos: [15, 19, 22, 24, 26, 28, 33, 37, 41, 52] },
  { region: "Oeste", tiempos: [10, 13, 14, 17, 19, 20, 23, 26, 30, 35] },
  { region: "Centro", tiempos: [6, 8, 9, 10, 12, 13, 15, 17, 19, 23] },
];

export default function BoxPlotDemo() {
  return (
    <div className="w-full max-w-xl">
      <BoxPlot
        className="aspect-auto h-64"
        data={data}
        index="region"
        valueFormatter={(v) => `${v} min`}
        values="tiempos"
      />
    </div>
  );
}
