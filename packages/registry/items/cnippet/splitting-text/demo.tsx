import { SplittingText } from "@reg/cnippet/splitting-text/splitting-text";

export default function SplittingTextDemo() {
  return (
    <div className="max-w-xl p-8">
      <SplittingText as="h2" className="text-3xl font-bold" splitBy="chars" preset="slide-up" staggerDuration={0.03}>
        Animaciones que dan vida a tu texto
      </SplittingText>
    </div>
  );
}
