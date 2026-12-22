export interface BadgeWithColorsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeWithColors({ text = "Secondary", className }: BadgeWithColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="badge badge-primary">Primary</div>
      <div className="badge badge-secondary">{text}</div>
      <div className="badge badge-accent">Accent</div>
      <div className="badge badge-neutral">Neutral</div>
      <div className="badge badge-info">Info</div>
      <div className="badge badge-success">Success</div>
      <div className="badge badge-warning">Warning</div>
      <div className="badge badge-error">Error</div>
    </div>
  )
}
