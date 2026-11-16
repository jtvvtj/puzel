/**
 * Utilidades de Tremor Raw (Apache-2.0) agrupadas en un solo archivo por item:
 * cx, focusRing, focusInput, hasErrorInput, chartColors, getYAxisDomain,
 * hasOnlyOneValueForKey, useOnWindowResize + un shim mínimo de `tailwind-variants`
 * (tv con base/slots/variants/defaultVariants) para no depender de ese paquete.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// ---- cx ----
export function cx(...args: ClassValue[]) {
  return twMerge(clsx(...args))
}

// ---- focusRing ----
export const focusRing = [
  // base
  "outline outline-offset-2 outline-0 focus-visible:outline-2",
  // outline color
  "outline-blue-500 dark:outline-blue-500",
]

// ---- focusInput ----
export const focusInput = [
  // base
  "focus:ring-2",
  // ring color
  "focus:ring-blue-200 dark:focus:ring-blue-700/30",
  // border color
  "focus:border-blue-500 dark:focus:border-blue-700",
]

// ---- hasErrorInput ----
export const hasErrorInput = [
  // base
  "ring-2",
  // border color
  "border-red-500 dark:border-red-700",
  // ring color
  "ring-red-200 dark:ring-red-700/30",
]

// ---- chartColors ----
export type ColorUtility = "bg" | "stroke" | "fill" | "text"

export const chartColors = {
  blue: {
    bg: "bg-blue-500",
    stroke: "stroke-blue-500",
    fill: "fill-blue-500",
    text: "text-blue-500",
  },
  emerald: {
    bg: "bg-emerald-500",
    stroke: "stroke-emerald-500",
    fill: "fill-emerald-500",
    text: "text-emerald-500",
  },
  violet: {
    bg: "bg-violet-500",
    stroke: "stroke-violet-500",
    fill: "fill-violet-500",
    text: "text-violet-500",
  },
  amber: {
    bg: "bg-amber-500",
    stroke: "stroke-amber-500",
    fill: "fill-amber-500",
    text: "text-amber-500",
  },
  gray: {
    bg: "bg-gray-500",
    stroke: "stroke-gray-500",
    fill: "fill-gray-500",
    text: "text-gray-500",
  },
  cyan: {
    bg: "bg-cyan-500",
    stroke: "stroke-cyan-500",
    fill: "fill-cyan-500",
    text: "text-cyan-500",
  },
  pink: {
    bg: "bg-pink-500",
    stroke: "stroke-pink-500",
    fill: "fill-pink-500",
    text: "text-pink-500",
  },
  lime: {
    bg: "bg-lime-500",
    stroke: "stroke-lime-500",
    fill: "fill-lime-500",
    text: "text-lime-500",
  },
  fuchsia: {
    bg: "bg-fuchsia-500",
    stroke: "stroke-fuchsia-500",
    fill: "fill-fuchsia-500",
    text: "text-fuchsia-500",
  },
} as const satisfies {
  [color: string]: {
    [key in ColorUtility]: string
  }
}

export type AvailableChartColorsKeys = keyof typeof chartColors

export const AvailableChartColors: AvailableChartColorsKeys[] = Object.keys(
  chartColors,
) as Array<AvailableChartColorsKeys>

export const constructCategoryColors = (
  categories: string[],
  colors: AvailableChartColorsKeys[],
): Map<string, AvailableChartColorsKeys> => {
  const categoryColors = new Map<string, AvailableChartColorsKeys>()
  categories.forEach((category, index) => {
    categoryColors.set(category, colors[index % colors.length])
  })
  return categoryColors
}

export const getColorClassName = (
  color: AvailableChartColorsKeys,
  type: ColorUtility,
): string => {
  const fallbackColor = {
    bg: "bg-gray-500",
    stroke: "stroke-gray-500",
    fill: "fill-gray-500",
    text: "text-gray-500",
  }
  return chartColors[color]?.[type] ?? fallbackColor[type]
}

// ---- getYAxisDomain ----
export const getYAxisDomain = (
  autoMinValue: boolean,
  minValue: number | undefined,
  maxValue: number | undefined,
) => {
  const minDomain = autoMinValue ? "auto" : (minValue ?? 0)
  const maxDomain = maxValue ?? "auto"
  return [minDomain, maxDomain]
}

// ---- hasOnlyOneValueForKey ----
export function hasOnlyOneValueForKey(
  array: any[],
  keyToCheck: string,
): boolean {
  const val: any[] = []

  for (const obj of array) {
    if (Object.prototype.hasOwnProperty.call(obj, keyToCheck)) {
      val.push(obj[keyToCheck])
      if (val.length > 1) {
        return false
      }
    }
  }

  return true
}

// ---- useOnWindowResize ----
export const useOnWindowResize = (handler: () => void) => {
  React.useEffect(() => {
    const handleResize = () => {
      handler()
    }
    handleResize()
    window.addEventListener("resize", handleResize)

    return () => window.removeEventListener("resize", handleResize)
  }, [handler])
}

// ---- shim de tailwind-variants (subset usado por Tremor Raw) ----
type ClassProp = { class?: ClassValue; className?: ClassValue }
type VariantValue = ClassValue | Record<string, ClassValue>
type VariantsConfig = Record<string, Record<string, VariantValue>>
type StringToBoolean<T> = T extends "true" | "false" ? boolean : T
type VariantSelection<V extends VariantsConfig> = {
  [K in keyof V]?: StringToBoolean<keyof V[K]> | null | undefined
}
type SlotFns<S> = { [K in keyof S | "base"]: (opts?: ClassProp) => string }

type TVConfig<V extends VariantsConfig, S extends Record<string, ClassValue> | undefined> = {
  base?: ClassValue
  slots?: S
  variants?: V
  defaultVariants?: VariantSelection<V>
}

export function tv<V extends VariantsConfig, S extends Record<string, ClassValue>>(
  config: TVConfig<V, S> & { slots: S },
): (props?: VariantSelection<V>) => SlotFns<S>
export function tv<V extends VariantsConfig>(
  config: TVConfig<V, undefined>,
): (props?: VariantSelection<V> & ClassProp) => string
export function tv(config: TVConfig<VariantsConfig, Record<string, ClassValue> | undefined>) {
  const { base, slots, variants = {}, defaultVariants = {} } = config
  const isSlotMap = (v: VariantValue): v is Record<string, ClassValue> =>
    !!slots && typeof v === "object" && v !== null && !Array.isArray(v)
  const pick = (props: Record<string, unknown> | undefined) =>
    Object.keys(variants).map((key) => {
      const sel = props?.[key] ?? (defaultVariants as Record<string, unknown>)[key]
      return sel == null ? undefined : variants[key]![String(sel)]
    })
  if (!slots) {
    return (props?: Record<string, unknown> & ClassProp) =>
      cx(base, ...pick(props).map((v) => v as ClassValue), props?.class, props?.className)
  }
  return (props?: Record<string, unknown>) => {
    const chosen = pick(props)
    const result: Record<string, (opts?: ClassProp) => string> = {}
    for (const slot of ["base", ...Object.keys(slots)]) {
      const slotBase = slot === "base" ? base : slots[slot]
      const fromVariants = chosen.map((v) =>
        v == null ? undefined : isSlotMap(v) ? v[slot] : slot === "base" ? v : undefined,
      )
      result[slot] = (opts?: ClassProp) => cx(slotBase, ...fromVariants, opts?.class, opts?.className)
    }
    return result
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type VariantProps<T extends (...args: any) => any> = Omit<
  NonNullable<Parameters<T>[0]>,
  "class" | "className"
>
