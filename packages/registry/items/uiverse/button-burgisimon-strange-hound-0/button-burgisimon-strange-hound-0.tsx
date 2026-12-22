export interface ButtonBurgisimonStrangeHound0Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonBurgisimonStrangeHound0({ text = "HOVER ME", className }: ButtonBurgisimonStrangeHound0Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-burgisimon-strange-hound-0 " + className : "puzel-uiverse-button-burgisimon-strange-hound-0"}
      style={{ display: "contents" }}
    >
      <div className="div">
        <button className="button"><span className="span">{text}</span></button>
      </div>
    </div>
  )
}
