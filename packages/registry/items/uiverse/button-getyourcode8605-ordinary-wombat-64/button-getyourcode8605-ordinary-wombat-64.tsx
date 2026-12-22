export interface ButtonGetyourcode8605OrdinaryWombat64Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonGetyourcode8605OrdinaryWombat64({ text = "HOVER AND CLICK ME!", className }: ButtonGetyourcode8605OrdinaryWombat64Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-getyourcode8605-ordinary-wombat-64 " + className : "puzel-uiverse-button-getyourcode8605-ordinary-wombat-64"}
      style={{ display: "contents" }}
    >
      <button type="button" className="glow-on-hover">{text}</button>
    </div>
  )
}
