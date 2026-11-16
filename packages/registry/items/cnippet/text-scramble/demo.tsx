import { TextScramble } from "@reg/cnippet/text-scramble/text-scramble";

export default function TextScrambleDemo() {
  return (
    <div className="p-8">
      <TextScramble className="font-mono text-2xl uppercase" duration={1.2}>
        Descifrando mensaje
      </TextScramble>
    </div>
  );
}
