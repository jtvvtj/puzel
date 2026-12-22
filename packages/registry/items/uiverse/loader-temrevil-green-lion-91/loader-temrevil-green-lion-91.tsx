export interface LoaderTemrevilGreenLion91Props {
  /** Clase CSS */
  className?: string
}

export function LoaderTemrevilGreenLion91({ className }: LoaderTemrevilGreenLion91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-temrevil-green-lion-91 " + className : "puzel-uiverse-loader-temrevil-green-lion-91"}
      style={{ display: "contents" }}
    >
      <div className="loading">
        <div className="loading-box">
          <div className="WH color l1" />
          <div className="ball color" />
          <div className="WH color l2" />
        </div>
      </div>
    </div>
  )
}
