import { NativeFlipText } from "@reg/uitripled/native-flip-text-carbon/native-flip-text-carbon";

export default function NativeFlipTextCarbonDemo() {
  return (
    <h2 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
      Hecho para
      <NativeFlipText words={["diseñadores", "desarrolladores", "equipos", "startups"]} duration={2000} />
    </h2>
  );
}
