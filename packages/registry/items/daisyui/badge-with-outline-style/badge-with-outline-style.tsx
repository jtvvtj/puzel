export interface BadgeWithOutlineStyleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeWithOutlineStyle({ text = "Secondary", className }: BadgeWithOutlineStyleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="badge badge-outline badge-primary">Primary</div>
      <div className="badge badge-outline badge-secondary">{text}</div>
      <div className="badge badge-outline badge-accent">Accent</div>
      <div className="badge badge-outline badge-info">Info</div>
      <div className="badge badge-outline badge-success">Success</div>
      <div className="badge badge-outline badge-warning">Warning</div>
      <div className="badge badge-outline badge-error">Error</div>
    </div>
  )
}
