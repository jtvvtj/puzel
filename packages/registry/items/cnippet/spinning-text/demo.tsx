import { SpinningText } from "@reg/cnippet/spinning-text/spinning-text";

export default function SpinningTextDemo() {
  return (
    <div className="grid place-items-center p-16">
      <SpinningText duration={12} radius={5} className="font-mono text-sm uppercase">
        {"diseño • código • movimiento • "}
      </SpinningText>
    </div>
  );
}
