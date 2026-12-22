export interface StatusBasicoProps {
  /** Clase CSS */
  className?: string
}

export function StatusBasico({ className }: StatusBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="status" />
    </div>
  )
}
