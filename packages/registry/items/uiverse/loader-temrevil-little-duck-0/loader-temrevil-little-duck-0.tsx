export interface LoaderTemrevilLittleDuck0Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderTemrevilLittleDuck0({ text = "X", className }: LoaderTemrevilLittleDuck0Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-temrevil-little-duck-0 " + className : "puzel-uiverse-loader-temrevil-little-duck-0"}
      style={{ display: "contents" }}
    >
      <div className="loading">
        <div className="loading-wide">
          <div className="l1 color" />
          <div className="l2 color" />
          <div className="e1 color animation-effect-light" />
          <div className="e2 color animation-effect-light-d" />
          <div className="e3 animation-effect-rot">{text}</div>
          <div className="e4 color animation-effect-light" />
          <div className="e5 color animation-effect-light-d" />
          <div className="e6 animation-effect-scale">*</div>
          <div className="e7 color" />
          <div className="e8 color" />
        </div>
      </div>
    </div>
  )
}
