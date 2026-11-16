"use client";

import { motion, useTransform } from "motion/react";
import { useState } from "react";
import {
  AI_STATE_MOTION,
  type AIState,
  getAIStateAccentColor,
  useSimulatedAmplitude,
} from "./ai-core";

const ETIQUETAS: Record<AIState, string> = {
  idle: "En reposo",
  listening: "Escuchando",
  thinking: "Pensando",
  streaming: "Respondiendo",
  done: "Listo",
  error: "Error",
};

/** Visualiza los presets de movimiento por estado que exporta ai-core. */
export default function AICoreDemo() {
  const [state, setState] = useState<AIState>("listening");
  const preset = AI_STATE_MOTION[state];
  const amplitude = useSimulatedAmplitude(state);
  const scale = useTransform(amplitude, (a) => preset.scale + a * preset.reactivity * 0.4);
  const accent = getAIStateAccentColor(state, "oklch(0.65 0.2 270)");

  return (
    <div className="flex w-[360px] flex-col items-center gap-6">
      <motion.div
        className="size-28 rounded-full"
        style={{
          scale,
          background: `radial-gradient(circle at 35% 30%, white, ${accent})`,
          boxShadow: `0 0 ${40 * preset.glow}px ${accent}`,
          filter: `saturate(${preset.saturation}) hue-rotate(${preset.hueRotate}deg)`,
        }}
      />
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(ETIQUETAS) as AIState[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setState(s)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${s === state ? "bg-foreground text-background" : "hover:bg-muted"}`}
          >
            {ETIQUETAS[s]}
          </button>
        ))}
      </div>
      <dl className="grid w-full grid-cols-3 gap-2 text-center text-xs">
        {(["intensity", "glow", "speed"] as const).map((k) => (
          <div key={k} className="rounded-lg border p-2">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-mono font-medium">{preset[k]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
