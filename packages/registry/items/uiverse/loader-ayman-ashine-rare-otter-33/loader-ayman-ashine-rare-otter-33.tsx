export interface LoaderAymanAshineRareOtter33Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderAymanAshineRareOtter33({ text = "loading", className }: LoaderAymanAshineRareOtter33Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-ayman-ashine-rare-otter-33 " + className : "puzel-uiverse-loader-ayman-ashine-rare-otter-33"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="layer">{text}</div>
        <div className="layer">loading</div>
      </div>
    </div>
  )
}
