import { NativeTypewriter } from "@reg/uitripled/native-typewriter/native-typewriter";

export default function NativeTypewriterDemo() {
  return (
    <div className="max-w-md text-2xl font-semibold tracking-tight">
      <NativeTypewriter
        content={["Diseña más rápido.", "Prototipa en minutos.", "Publica sin fricción."]}
        loop
        speed="medium"
      />
    </div>
  );
}
