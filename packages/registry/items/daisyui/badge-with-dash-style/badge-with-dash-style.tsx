export interface BadgeWithDashStyleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeWithDashStyle({ text = "Secondary", className }: BadgeWithDashStyleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="badge badge-dash badge-primary">Primary</div>
      <div className="badge badge-dash badge-secondary">{text}</div>
      <div className="badge badge-dash badge-accent">Accent</div>
      <div className="badge badge-dash badge-info">Info</div>
      <div className="badge badge-dash badge-success">Success</div>
      <div className="badge badge-dash badge-warning">Warning</div>
      <div className="badge badge-dash badge-error">Error</div>
    </div>
  )
}
