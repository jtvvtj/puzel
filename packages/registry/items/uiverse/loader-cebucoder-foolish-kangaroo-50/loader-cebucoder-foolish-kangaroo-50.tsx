export interface LoaderCebucoderFoolishKangaroo50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderCebucoderFoolishKangaroo50({ text = "Redirecting...", className }: LoaderCebucoderFoolishKangaroo50Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-cebucoder-foolish-kangaroo-50 " + className : "tgh-uiverse-loader-cebucoder-foolish-kangaroo-50"}
      style={{ display: "contents" }}
    >
      <div className="loader"><label>{text}</label><div className="loading" /></div>
    </div>
  )
}
