import { useEffect, useState } from "react";
import { TextMorph } from "@reg/cnippet/text-morph/text-morph";

const WORDS = ["Hola", "Bienvenido", "Empecemos", "Listo"];

export default function TextMorphDemo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % WORDS.length), 2000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center gap-4 p-8">
      <TextMorph className="text-4xl font-bold">{WORDS[i]!}</TextMorph>
      <button
        type="button"
        className="rounded-md border px-3 py-1.5 text-sm"
        onClick={() => setI((v) => (v + 1) % WORDS.length)}
      >
        Siguiente palabra
      </button>
    </div>
  );
}
