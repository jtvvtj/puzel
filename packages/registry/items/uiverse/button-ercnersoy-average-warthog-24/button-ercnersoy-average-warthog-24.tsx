export interface ButtonErcnersoyAverageWarthog24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonErcnersoyAverageWarthog24({ text = "BUTTON", className }: ButtonErcnersoyAverageWarthog24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-ercnersoy-average-warthog-24 " + className : "puzel-uiverse-button-ercnersoy-average-warthog-24"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
