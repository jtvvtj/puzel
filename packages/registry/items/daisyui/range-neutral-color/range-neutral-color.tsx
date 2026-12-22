export interface RangeNeutralColorProps {
  /** Clase CSS */
  className?: string
}

export function RangeNeutralColor({ className }: RangeNeutralColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="range" min="0" max="100" defaultValue="40" className="range range-neutral" />
    </div>
  )
}
