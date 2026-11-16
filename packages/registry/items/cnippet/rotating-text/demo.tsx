import { RotatingText } from "@reg/cnippet/rotating-text/rotating-text";

export default function RotatingTextDemo() {
  return (
    <div className="flex items-center gap-2 p-8 text-3xl font-bold">
      <span>Crea sitios</span>
      <RotatingText className="text-primary" words={["rápidos", "accesibles", "elegantes", "modernos"]} interval={2000} />
    </div>
  );
}
