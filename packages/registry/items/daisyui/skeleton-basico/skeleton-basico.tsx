export interface SkeletonBasicoProps {
  /** Clase CSS */
  className?: string
}

export function SkeletonBasico({ className }: SkeletonBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="skeleton h-32 w-32" />
    </div>
  )
}
