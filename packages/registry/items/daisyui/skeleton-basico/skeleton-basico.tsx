export interface SkeletonBasicoProps {
  /** Clase CSS */
  className?: string
}

export function SkeletonBasico({ className }: SkeletonBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="skeleton h-32 w-32" />
    </div>
  )
}
