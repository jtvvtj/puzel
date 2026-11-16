import { FunnelChart } from "@reg/cnippet/funnel-chart/funnel-chart";

const data = [
  { etapa: "Visitas", usuarios: 12400 },
  { etapa: "Registro", usuarios: 4820 },
  { etapa: "Prueba activada", usuarios: 2310 },
  { etapa: "Plan de pago", usuarios: 940 },
  { etapa: "Renovación", usuarios: 610 },
];

export default function FunnelChartDemo() {
  return (
    <div className="w-full max-w-xl">
      <FunnelChart category="usuarios" data={data} index="etapa" showDropOff />
    </div>
  );
}
