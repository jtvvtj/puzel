"use client"
import * as React from "react"
import type { AnimationVariantsT } from "./animation-variants"
import type { StaggerDirection } from "./set-stagger-direction"

type Ctx = {
  animation: AnimationVariantsT
  staggerDirection: StaggerDirection
  staggerValue: number
  setAnimation: (a: AnimationVariantsT) => void
  setStaggerDirection: (d: StaggerDirection) => void
  setStaggerValue: (v: number) => void
}
const AnimationCtx = React.createContext<Ctx | null>(null)
const ANIMATIONS: AnimationVariantsT[] = ["left", "right", "top", "bottom", "z", "blur", "opacity", "rotateX", "rotateY", "rotateZ"]
const DIRECTIONS: StaggerDirection[] = ["first", "center", "last", "random"]
const DIRECTION_LABEL: Record<StaggerDirection, string> = { first: "Desde el inicio", center: "Desde el centro", last: "Desde el final", random: "Aleatorio" }

export function AnimationConfig({ children }: { children: React.ReactNode }) {
  const [animation, setAnimation] = React.useState<AnimationVariantsT>("left")
  const [staggerDirection, setStaggerDirection] = React.useState<StaggerDirection>("first")
  const [staggerValue, setStaggerValue] = React.useState(0.05)
  return (
    <AnimationCtx.Provider value={{ animation, staggerDirection, staggerValue, setAnimation, setStaggerDirection, setStaggerValue }}>
      {children}
    </AnimationCtx.Provider>
  )
}

export function useSetAnimationConfig(): Ctx {
  const ctx = React.useContext(AnimationCtx)
  if (!ctx) throw new Error("useSetAnimationConfig debe usarse dentro de <AnimationConfig>")
  return ctx
}

const selectCls = "h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground"

export function AnimationSelector() {
  const { animation, setAnimation } = useSetAnimationConfig()
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Animación
      <select className={selectCls} value={animation} onChange={(e) => setAnimation(e.target.value as AnimationVariantsT)}>
        {ANIMATIONS.map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
      </select>
    </label>
  )
}

export function StaggerSelector() {
  const { staggerDirection, setStaggerDirection } = useSetAnimationConfig()
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Escalonado
      <select className={selectCls} value={staggerDirection} onChange={(e) => setStaggerDirection(e.target.value as StaggerDirection)}>
        {DIRECTIONS.map((d) => (
          <option key={d} value={d}>{DIRECTION_LABEL[d]}</option>
        ))}
      </select>
    </label>
  )
}

export function StaggerInput() {
  const { staggerValue, setStaggerValue } = useSetAnimationConfig()
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Retardo
      <input className={selectCls + " w-20"} type="number" min={0} max={1} step={0.01} value={staggerValue} onChange={(e) => setStaggerValue(Number(e.target.value) || 0)} />
    </label>
  )
}
