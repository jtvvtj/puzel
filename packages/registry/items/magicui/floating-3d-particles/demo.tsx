"use client"

import { ArrowRight } from "lucide-react"
import { useEffect as useThemeEffect, useState as useThemeState } from "react"

/** Sustituto local de `useTheme` (next-themes): lee y escribe la clase `dark` de <html>. */
function useTheme() {
  const read = () =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light"
  const [theme, setState] = useThemeState(read)
  useThemeEffect(() => {
    const mo = new MutationObserver(() => setState(read()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])
  const setTheme = (t: string) => document.documentElement.classList.toggle("dark", t === "dark")
  return { theme, resolvedTheme: theme, systemTheme: theme, setTheme, themes: ["light", "dark"] }
}

import { Floating3DParticles } from "@reg/magicui/floating-3d-particles/floating-3d-particles"

export default function Component() {
  const { resolvedTheme } = useTheme()
  const color = resolvedTheme === "dark" ? "#ffffff" : "#000000"

  return (
    <div className="bg-background relative flex h-[500px] w-full items-center justify-center overflow-hidden rounded-lg border">
      <Floating3DParticles color={color} />

      <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center">
        <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
          Build something magical
        </h2>
        <p className="text-muted-foreground max-w-xl text-base md:text-lg">
          A pseudo-3D particle background that stays behind your content with
          continuous rotation and buoyant drift.
        </p>
        <button
          type="button"
          className="bg-foreground text-background inline-flex h-11 items-center gap-2 rounded-lg px-6 font-medium no-underline transition-opacity hover:opacity-90"
        >
          Get Started
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  )
}
