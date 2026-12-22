export interface ProgressPrimaryColorProps {
  /** Clase CSS */
  className?: string
}

export function ProgressPrimaryColor({ className }: ProgressPrimaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <progress className="progress progress-primary w-56" value="0" max="100" />
      <progress className="progress progress-primary w-56" value="10" max="100" />
      <progress className="progress progress-primary w-56" value="40" max="100" />
      <progress className="progress progress-primary w-56" value="70" max="100" />
      <progress className="progress progress-primary w-56" value="100" max="100" />
    </div>
  )
}
