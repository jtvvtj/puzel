export interface LoaderGaganGvWetDolphin100Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderGaganGvWetDolphin100({ text = "L", className }: LoaderGaganGvWetDolphin100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-gagan-gv-wet-dolphin-100 " + className : "puzel-uiverse-loader-gagan-gv-wet-dolphin-100"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <span>{text}</span>
        {" "}
        <span>O</span>
        {" "}
        <span>A</span>
        {" "}
        <span>D</span>
        {" "}
        <span>I</span>
        {" "}
        <span>N</span>
        {" "}
        <span>G</span>
      </div>
    </div>
  )
}
