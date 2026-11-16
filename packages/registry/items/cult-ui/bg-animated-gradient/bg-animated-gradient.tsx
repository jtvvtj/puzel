"use client"

import React, { useEffect } from "react"
import { motion, useAnimation } from "motion/react"

interface GradientStop {
  color: string
  position: number
}

interface GradientType {
  stops: GradientStop[]
  centerX: number
  centerY: number
}

interface GradientAnimationProps {
  gradients?: GradientType[]
  animationDuration?: number
  className?: string
}

const DEFAULT_GRADIENTS: GradientType[] = [
  {
    stops: [
      { color: "#7c3aed", position: 0 },
      { color: "#2563eb", position: 50 },
      { color: "#0f172a", position: 100 },
    ],
    centerX: 20,
    centerY: 30,
  },
  {
    stops: [
      { color: "#db2777", position: 0 },
      { color: "#7c3aed", position: 45 },
      { color: "#0f172a", position: 100 },
    ],
    centerX: 80,
    centerY: 60,
  },
  {
    stops: [
      { color: "#0891b2", position: 0 },
      { color: "#4f46e5", position: 55 },
      { color: "#0f172a", position: 100 },
    ],
    centerX: 50,
    centerY: 90,
  },
]

export const GradientAnimation: React.FC<GradientAnimationProps> = ({
  gradients = DEFAULT_GRADIENTS,
  animationDuration = 8,
  className = "",
}) => {
  const controls = useAnimation()

  useEffect(() => {
    controls.start({
      background: gradients.map(
        (g) =>
          `radial-gradient(circle at ${g.centerX}% ${g.centerY}%, ${g.stops
            .map((s) => `${s.color} ${s.position}%`)
            .join(", ")})`
      ),
      transition: {
        duration: animationDuration,
        repeat: Infinity,
        repeatType: "reverse",
        ease: "linear",
      },
    })
  }, [controls, gradients, animationDuration])

  return (
    <motion.div
      className={`absolute inset-0 h-full w-full ${className}`}
      animate={controls}
    />
  )
}

export default React.memo(GradientAnimation)
