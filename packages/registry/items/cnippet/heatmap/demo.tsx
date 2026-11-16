import { Heatmap } from "@reg/cnippet/heatmap/heatmap";

const dias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const horas = Array.from({ length: 12 }, (_, i) => `${i * 2}h`);

const data = dias.flatMap((dia, d) =>
  horas.map((hora, h) => {
    const laboral = d < 5 ? 1 : 0.45;
    const pico = Math.exp(-((h - 6) ** 2) / 8);
    return { dia, hora, eventos: Math.round((20 + 180 * pico) * laboral + ((d * 7 + h * 3) % 11)) };
  }),
);

export default function HeatmapDemo() {
  return (
    <div className="w-full max-w-xl">
      <Heatmap data={data} showLegend value="eventos" x="hora" y="dia" />
    </div>
  );
}
