export interface LoaderFelipesntrOddWasp90Props {
  /** Clase CSS */
  className?: string
}

export function LoaderFelipesntrOddWasp90({ className }: LoaderFelipesntrOddWasp90Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-felipesntr-odd-wasp-90 " + className : "puzel-uiverse-loader-felipesntr-odd-wasp-90"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="in" />
        <div className="out-1" />
        <div className="out-2" />
        <div className="out-3" />
      </div>
    </div>
  )
}
