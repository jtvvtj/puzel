export interface ButtonAbrahamcalsinSourDonkey65Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAbrahamcalsinSourDonkey65({ text = "BUTTON", className }: ButtonAbrahamcalsinSourDonkey65Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-abrahamcalsin-sour-donkey-65 " + className : "puzel-uiverse-button-abrahamcalsin-sour-donkey-65"}
      style={{ display: "contents" }}
    >
      <button><span>{text}</span></button>
    </div>
  )
}
