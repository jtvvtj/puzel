export interface ButtonAqfoxFatLadybug84Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAqfoxFatLadybug84({ text = "BUTTON", className }: ButtonAqfoxFatLadybug84Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-aqfox-fat-ladybug-84 " + className : "tgh-uiverse-button-aqfox-fat-ladybug-84"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
