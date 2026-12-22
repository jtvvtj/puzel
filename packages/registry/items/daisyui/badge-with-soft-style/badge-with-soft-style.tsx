export interface BadgeWithSoftStyleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeWithSoftStyle({ text = "Secondary", className }: BadgeWithSoftStyleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="badge badge-soft badge-primary">Primary</div>
      <div className="badge badge-soft badge-secondary">{text}</div>
      <div className="badge badge-soft badge-accent">Accent</div>
      <div className="badge badge-soft badge-info">Info</div>
      <div className="badge badge-soft badge-success">Success</div>
      <div className="badge badge-soft badge-warning">Warning</div>
      <div className="badge badge-soft badge-error">Error</div>
    </div>
  )
}
