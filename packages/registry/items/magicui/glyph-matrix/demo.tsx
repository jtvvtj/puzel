"use client"

import { useEffect, useState } from "react"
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

import { GlyphMatrix } from "@reg/magicui/glyph-matrix/glyph-matrix"

export default function GlyphMatrixDemo() {
  const { resolvedTheme } = useTheme()
  // Start neutral so the first frame is visible in both themes, then adopt
  // the resolved theme color once it's known.
  const [color, setColor] = useState("#6B7280")

  useEffect(() => {
    if (!resolvedTheme) return
    setColor(resolvedTheme === "dark" ? "#ffffff" : "#000000")
  }, [resolvedTheme])

  return (
    <div className="border-border bg-background relative h-[400px] w-full overflow-hidden rounded-lg border">
      <GlyphMatrix
        glyphs="01·•+*/\<>="
        cellSize={14}
        mutationRate={0.04}
        interval={90}
        fadeBottom={0.6}
        color={color}
      />
    </div>
  )
}
