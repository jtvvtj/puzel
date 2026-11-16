import { TextShimmerWave } from "@reg/cnippet/text-shimmer-wave/text-shimmer-wave";

export default function TextShimmerWaveDemo() {
  return (
    <div className="p-8">
      <TextShimmerWave className="font-mono text-2xl" duration={1}>
        Generando respuesta...
      </TextShimmerWave>
    </div>
  );
}
