export interface ButtonRodrigorvsnTidyDingo23Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonRodrigorvsnTidyDingo23({ text = "button", className }: ButtonRodrigorvsnTidyDingo23Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-rodrigorvsn-tidy-dingo-23 " + className : "tgh-uiverse-button-rodrigorvsn-tidy-dingo-23"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
