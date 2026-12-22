export interface LoadingInfinityProps {
  /** Clase CSS */
  className?: string
}

export function LoadingInfinity({ className }: LoadingInfinityProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="loading loading-infinity loading-xs" />
      <span className="loading loading-infinity loading-sm" />
      <span className="loading loading-infinity loading-md" />
      <span className="loading loading-infinity loading-lg" />
      <span className="loading loading-infinity loading-xl" />
    </div>
  )
}
