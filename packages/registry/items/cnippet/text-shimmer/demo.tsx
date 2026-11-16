import { TextShimmer } from "@reg/cnippet/text-shimmer/text-shimmer";

export default function TextShimmerDemo() {
  return (
    <div className="p-8">
      <TextShimmer className="font-mono text-2xl" duration={1.5}>
        Cargando tus datos...
      </TextShimmer>
    </div>
  );
}
