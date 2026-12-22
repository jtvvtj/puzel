export interface ButtonHssqrshiLightRattlesnake90Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonHssqrshiLightRattlesnake90({ text = "Join Now", className }: ButtonHssqrshiLightRattlesnake90Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-hssqrshi-light-rattlesnake-90 " + className : "puzel-uiverse-button-hssqrshi-light-rattlesnake-90"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}<span className="arrow">&gt;</span></button>
    </div>
  )
}
