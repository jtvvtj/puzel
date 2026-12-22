export interface LoaderDiox221SilentTermite64Props {
  /** Clase CSS */
  className?: string
}

export function LoaderDiox221SilentTermite64({ className }: LoaderDiox221SilentTermite64Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-diox221-silent-termite-64 " + className : "puzel-uiverse-loader-diox221-silent-termite-64"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="circle circle-1" />
        <div className="circle circle-2" />
        <div className="circle circle-3" />
        <div className="circle circle-4" />
      </div>
    </div>
  )
}
