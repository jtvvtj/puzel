export interface LoadingSpinnerProps {
  /** Clase CSS */
  className?: string
}

export function LoadingSpinner({ className }: LoadingSpinnerProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="loading loading-spinner loading-xs" />
      <span className="loading loading-spinner loading-sm" />
      <span className="loading loading-spinner loading-md" />
      <span className="loading loading-spinner loading-lg" />
      <span className="loading loading-spinner loading-xl" />
    </div>
  )
}
