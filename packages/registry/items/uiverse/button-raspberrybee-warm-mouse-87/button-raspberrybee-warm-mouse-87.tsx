export interface ButtonRaspberrybeeWarmMouse87Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonRaspberrybeeWarmMouse87({ text = "Send", className }: ButtonRaspberrybeeWarmMouse87Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-raspberrybee-warm-mouse-87 " + className : "puzel-uiverse-button-raspberrybee-warm-mouse-87"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
