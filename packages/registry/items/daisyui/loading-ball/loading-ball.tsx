export interface LoadingBallProps {
  /** Clase CSS */
  className?: string
}

export function LoadingBall({ className }: LoadingBallProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="loading loading-ball loading-xs" />
      <span className="loading loading-ball loading-sm" />
      <span className="loading loading-ball loading-md" />
      <span className="loading loading-ball loading-lg" />
      <span className="loading loading-ball loading-xl" />
    </div>
  )
}
