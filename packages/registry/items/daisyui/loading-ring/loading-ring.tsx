export interface LoadingRingProps {
  /** Clase CSS */
  className?: string
}

export function LoadingRing({ className }: LoadingRingProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="loading loading-ring loading-xs" />
      <span className="loading loading-ring loading-sm" />
      <span className="loading loading-ring loading-md" />
      <span className="loading loading-ring loading-lg" />
      <span className="loading loading-ring loading-xl" />
    </div>
  )
}
