export interface ButtonPriyanshugupta28BraveMole100Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonPriyanshugupta28BraveMole100({ text = "Push Me", className }: ButtonPriyanshugupta28BraveMole100Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-priyanshugupta28-brave-mole-100 " + className : "tgh-uiverse-button-priyanshugupta28-brave-mole-100"}
      style={{ display: "contents" }}
    >
      <button className="pushable">
        <span className="shadow" />
        {" "}
        <span className="edge" />
        {" "}
        <span className="front">{text}</span>
      </button>
    </div>
  )
}
