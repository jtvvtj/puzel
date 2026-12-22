export interface ButtonMiSeriesUnluckyElephant56Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMiSeriesUnluckyElephant56({ text = "HOVER", className }: ButtonMiSeriesUnluckyElephant56Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mi-series-unlucky-elephant-56 " + className : "puzel-uiverse-button-mi-series-unlucky-elephant-56"}
      style={{ display: "contents" }}
    >
      <button className="container">
        <a href="#" />
        {" "}
        <a href="#" />
        {" "}
        <a href="#" />
        {" "}
        <a href="#" />
        <div className="card"><div className="card-header">{text}</div></div>
      </button>
    </div>
  )
}
