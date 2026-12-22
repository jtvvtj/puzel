export interface ButtonSalahkarrarThinWombat41Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSalahkarrarThinWombat41({ text = "Click me", className }: ButtonSalahkarrarThinWombat41Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-salahkarrar-thin-wombat-41 " + className : "puzel-uiverse-button-salahkarrar-thin-wombat-41"}
      style={{ display: "contents" }}
    >
      <button className="wave-button">{text}</button>
    </div>
  )
}
