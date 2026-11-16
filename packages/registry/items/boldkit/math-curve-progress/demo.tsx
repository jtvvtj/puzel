import { useEffect, useState } from 'react'
import { MathCurveProgress } from '@reg/boldkit/math-curve-progress/math-curve-progress'

export default function Demo() {
  const [value, setValue] = useState(35)
  useEffect(() => {
    const t = setInterval(() => setValue((v) => (v >= 100 ? 0 : v + 5)), 600)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="flex flex-col items-center gap-3">
      <MathCurveProgress value={value} showValue />
      <p className="text-sm font-bold uppercase">Subiendo archivos…</p>
    </div>
  )
}
