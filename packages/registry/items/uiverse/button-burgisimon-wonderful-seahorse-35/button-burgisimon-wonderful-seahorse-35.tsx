export interface ButtonBurgisimonWonderfulSeahorse35Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonBurgisimonWonderfulSeahorse35({ text = "Hold Me", className }: ButtonBurgisimonWonderfulSeahorse35Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-burgisimon-wonderful-seahorse-35 " + className : "tgh-uiverse-button-burgisimon-wonderful-seahorse-35"}
      style={{ display: "contents" }}
    >
      <button className="button font">{text}</button>
    </div>
  )
}
