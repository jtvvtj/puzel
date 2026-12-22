export interface ButtonErcnersoyNastyPanda71Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonErcnersoyNastyPanda71({ text = "HOVER ME", className }: ButtonErcnersoyNastyPanda71Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-ercnersoy-nasty-panda-71 " + className : "puzel-uiverse-button-ercnersoy-nasty-panda-71"}
      style={{ display: "contents" }}
    >
      <button className="button"><span className="text">{text}</span><div className="wave" /></button>
    </div>
  )
}
