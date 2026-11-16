import { useRef } from "react";
import { StickyScrollReveal } from "@reg/cnippet/sticky-scroll-reveal/sticky-scroll-reveal";

const Panel = ({ from, to, label }: { from: string; to: string; label: string }) => (
  <div
    className="flex size-full items-center justify-center font-semibold text-2xl text-white"
    style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
  >
    {label}
  </div>
);

const items = [
  {
    title: "Planifica",
    description: "Define objetivos, reparte tareas y fija fechas en un tablero compartido con todo el equipo.",
    content: <Panel from="#6366f1" to="#a855f7" label="Tablero" />,
  },
  {
    title: "Colabora",
    description: "Comenta en tiempo real, menciona a tus compañeros y mantén las decisiones en un solo lugar.",
    content: <Panel from="#0ea5e9" to="#22d3ee" label="Comentarios" />,
  },
  {
    title: "Automatiza",
    description: "Crea reglas que mueven tarjetas, avisan por correo y actualizan estados sin esfuerzo.",
    content: <Panel from="#10b981" to="#84cc16" label="Reglas" />,
  },
  {
    title: "Mide",
    description: "Revisa la velocidad del equipo y detecta cuellos de botella con reportes semanales.",
    content: <Panel from="#f59e0b" to="#ef4444" label="Reportes" />,
  },
];

export default function StickyScrollRevealDemo() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="h-[300px] w-full max-w-3xl overflow-y-auto rounded-xl border px-6" ref={ref}>
      <StickyScrollReveal containerRef={ref} items={items} />
    </div>
  );
}
