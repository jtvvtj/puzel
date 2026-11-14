export interface ButtonElijahwgummerPocHonestFalcon100Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonElijahwgummerPocHonestFalcon100({ text = "Button", className }: ButtonElijahwgummerPocHonestFalcon100Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-elijahwgummer-poc-honest-falcon-100 " + className : "tgh-uiverse-button-elijahwgummer-poc-honest-falcon-100"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <span>{text}</span>
        <div className="overlay" />
        <div className="shine" />
      </button>
    </div>
  )
}
