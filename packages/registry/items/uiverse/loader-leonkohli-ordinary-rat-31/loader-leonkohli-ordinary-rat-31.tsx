export interface LoaderLeonkohliOrdinaryRat31Props {
  /** Clase CSS */
  className?: string
}

export function LoaderLeonkohliOrdinaryRat31({ className }: LoaderLeonkohliOrdinaryRat31Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-leonkohli-ordinary-rat-31 " + className : "puzel-uiverse-loader-leonkohli-ordinary-rat-31"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="bubble" />
        <div className="bubble" />
        <div className="bubble" />
      </div>
    </div>
  )
}
