export interface LoaderBodyhcWonderfulPanther25Props {
  /** Clase CSS */
  className?: string
}

export function LoaderBodyhcWonderfulPanther25({ className }: LoaderBodyhcWonderfulPanther25Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-bodyhc-wonderful-panther-25 " + className : "tgh-uiverse-loader-bodyhc-wonderful-panther-25"}
      style={{ display: "contents" }}
    >
      <div className="custom-loader" />
    </div>
  )
}
