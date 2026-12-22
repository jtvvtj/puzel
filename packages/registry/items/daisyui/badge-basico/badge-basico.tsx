export interface BadgeBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeBasico({ text = "Badge", className }: BadgeBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="badge">{text}</span>
    </div>
  )
}
