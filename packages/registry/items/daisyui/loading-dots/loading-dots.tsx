export interface LoadingDotsProps {
  /** Clase CSS */
  className?: string
}

export function LoadingDots({ className }: LoadingDotsProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="loading loading-dots loading-xs" />
      <span className="loading loading-dots loading-sm" />
      <span className="loading loading-dots loading-md" />
      <span className="loading loading-dots loading-lg" />
      <span className="loading loading-dots loading-xl" />
    </div>
  )
}
