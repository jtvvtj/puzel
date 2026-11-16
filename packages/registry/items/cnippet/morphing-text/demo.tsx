import { MorphingText } from "@reg/cnippet/morphing-text/morphing-text";

export default function MorphingTextDemo() {
  return (
    <div className="w-full max-w-xl p-8">
      <MorphingText texts={["Crear", "Diseñar", "Lanzar", "Crecer"]} />
    </div>
  );
}
