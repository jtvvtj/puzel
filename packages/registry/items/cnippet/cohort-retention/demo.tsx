import { CohortRetention } from "@reg/cnippet/cohort-retention/cohort-retention";

const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun"];
const data = meses.map((mes, i) => ({
  cohort: `${mes} 2026`,
  size: 1200 + i * 140,
  values: Array.from({ length: 6 }, (_, p) =>
    p > 5 - i ? null : p === 0 ? 1 : +(0.62 * Math.pow(0.82, p - 1) + i * 0.01).toFixed(3),
  ),
}));

export default function CohortRetentionDemo() {
  return (
    <div className="w-full max-w-xl">
      <CohortRetention
        data={data}
        periodLabel={(p) => `Mes ${p}`}
        showLegend
        sizeFormatter={(s) => s.toLocaleString("es-ES")}
      />
    </div>
  );
}
