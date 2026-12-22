export interface ButtonKleenpulseDangerousHorse41Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKleenpulseDangerousHorse41({ text = "Button", className }: ButtonKleenpulseDangerousHorse41Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-kleenpulse-dangerous-horse-41 " + className : "puzel-uiverse-button-kleenpulse-dangerous-horse-41"}
      style={{ display: "contents" }}
    >
      <button className="btn">{text}</button>
    </div>
  )
}
