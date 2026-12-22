export interface ButtonTemrevilSlipperyFox2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonTemrevilSlipperyFox2({ text = "Charge & Go", className }: ButtonTemrevilSlipperyFox2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-temrevil-slippery-fox-2 " + className : "puzel-uiverse-button-temrevil-slippery-fox-2"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="b-hover">
          <div className="cir-1 filter" />
          <div className="cir-2 filter" />
          <div className="cir-3 filter" />
          <div className="cir-4 filter" />
          <div className="cir-5 filter" />
          <div className="cir-6 filter" />
        </div>
        {text}
      </button>
    </div>
  )
}
