export interface LoaderEscannordStrangeFalcon84Props {
  /** Clase CSS */
  className?: string
}

export function LoaderEscannordStrangeFalcon84({ className }: LoaderEscannordStrangeFalcon84Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-escannord-strange-falcon-84 " + className : "puzel-uiverse-loader-escannord-strange-falcon-84"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <span className="ball ball1" />
        {" "}
        <span className="ball" />
        {" "}
        <span className="ball" />
        {" "}
        <span className="ball" />
        {" "}
        <span className="ball" />
      </div>
    </div>
  )
}
