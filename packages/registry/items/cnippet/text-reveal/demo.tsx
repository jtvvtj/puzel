import { TextReveal } from "@reg/cnippet/text-reveal/text-reveal";

export default function TextRevealDemo() {
  return (
    <div className="max-w-xl p-8">
      <TextReveal as="h2" className="text-3xl font-bold" per="word" preset="blur">
        Construye experiencias que tus usuarios recordarán
      </TextReveal>
    </div>
  );
}
