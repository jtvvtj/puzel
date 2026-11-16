import { useRef } from "react";
import { RealtimeChart } from "@reg/cnippet/realtime-chart/realtime-chart";

export default function RealtimeChartDemo() {
  const last = useRef(420);
  const onTick = () => {
    last.current = Math.max(120, Math.min(900, last.current + (Math.random() - 0.5) * 80));
    return { rps: Math.round(last.current) };
  };
  return (
    <div className="w-full max-w-xl">
      <RealtimeChart
        categories={["rps"]}
        className="aspect-auto h-56"
        config={{ rps: { label: "Peticiones/s" } }}
        interval={1000}
        onTick={onTick}
        windowSize={30}
      />
    </div>
  );
}
