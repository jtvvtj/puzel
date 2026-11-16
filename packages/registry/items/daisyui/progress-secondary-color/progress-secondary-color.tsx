export interface ProgressSecondaryColorProps {
  /** Clase CSS */
  className?: string
}

export function ProgressSecondaryColor({ className }: ProgressSecondaryColorProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <progress className="progress progress-secondary w-56" value="0" max="100" />
      <progress className="progress progress-secondary w-56" value="10" max="100" />
      <progress className="progress progress-secondary w-56" value="40" max="100" />
      <progress className="progress progress-secondary w-56" value="70" max="100" />
      <progress className="progress progress-secondary w-56" value="100" max="100" />
    </div>
  )
}
