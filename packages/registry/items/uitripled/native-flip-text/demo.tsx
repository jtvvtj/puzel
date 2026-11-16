import { NativeFlipText } from "@reg/uitripled/native-flip-text/native-flip-text";

export default function NativeFlipTextDemo() {
  return (
    <h2 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
      Construye
      <NativeFlipText
        words={["más rápido", "con estilo", "sin límites", "en equipo"]}
        duration={2000}
        className="text-primary"
      />
    </h2>
  );
}
