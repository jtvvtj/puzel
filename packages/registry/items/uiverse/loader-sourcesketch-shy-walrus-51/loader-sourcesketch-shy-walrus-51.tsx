export interface LoaderSourcesketchShyWalrus51Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderSourcesketchShyWalrus51({ text = "Loading…", className }: LoaderSourcesketchShyWalrus51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-sourcesketch-shy-walrus-51 " + className : "puzel-uiverse-loader-sourcesketch-shy-walrus-51"}
      style={{ display: "contents" }}
    >
      <div className="cell">
        <div className="card"><span className="flower-loader">{text}</span></div>
      </div>
    </div>
  )
}
