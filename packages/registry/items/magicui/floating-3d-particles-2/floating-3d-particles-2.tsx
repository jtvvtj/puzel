"use client"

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
  const color = resolvedTheme === "dark" ? "#c4b5fd" : "#6d28d9"

  return (
    <div className="bg-background relative h-[500px] w-full overflow-hidden rounded-lg border">
      <Floating3DParticles
        color={color}
        depth={0.8}
        opacity={0.55}
        quantity={1000}
      />
    </div>
  )
}
