export interface StatusBasicoProps {
  /** Clase CSS */
  className?: string
}

export function StatusBasico({ className }: StatusBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="status" />
    </div>
  )
}
