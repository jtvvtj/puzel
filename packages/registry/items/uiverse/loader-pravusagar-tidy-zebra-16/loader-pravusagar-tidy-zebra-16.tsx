export interface LoaderPravusagarTidyZebra16Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderPravusagarTidyZebra16({ text = "Loading...", className }: LoaderPravusagarTidyZebra16Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-pravusagar-tidy-zebra-16 " + className : "puzel-uiverse-loader-pravusagar-tidy-zebra-16"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="loader-container">
          <div className="loader" />
          <div className="loading-text">{text}</div>
        </div>
      </div>
    </div>
  )
}
