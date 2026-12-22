export interface ButtonVikas7754CalmWombat35Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonVikas7754CalmWombat35({ text = "Button", className }: ButtonVikas7754CalmWombat35Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-vikas7754-calm-wombat-35 " + className : "puzel-uiverse-button-vikas7754-calm-wombat-35"}
      style={{ display: "contents" }}
    >
      <button className="box">{text}</button>
    </div>
  )
}
