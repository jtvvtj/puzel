export interface LoadingBarsProps {
  /** Clase CSS */
  className?: string
}

export function LoadingBars({ className }: LoadingBarsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="loading loading-bars loading-xs" />
      <span className="loading loading-bars loading-sm" />
      <span className="loading loading-bars loading-md" />
      <span className="loading loading-bars loading-lg" />
      <span className="loading loading-bars loading-xl" />
    </div>
  )
}
