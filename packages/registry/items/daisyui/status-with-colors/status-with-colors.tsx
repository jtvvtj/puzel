export interface StatusWithColorsProps {
  /** Clase CSS */
  className?: string
}

export function StatusWithColors({ className }: StatusWithColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div aria-label="status" className="status status-primary" />
      <div aria-label="status" className="status status-secondary" />
      <div aria-label="status" className="status status-accent" />
      <div aria-label="status" className="status status-neutral" />
      <div aria-label="info" className="status status-info" />
      <div aria-label="success" className="status status-success" />
      <div aria-label="warning" className="status status-warning" />
      <div aria-label="error" className="status status-error" />
    </div>
  )
}
