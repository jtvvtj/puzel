export interface LoaderCharlyTSwiftBulldog26Props {
  /** Clase CSS */
  className?: string
}

export function LoaderCharlyTSwiftBulldog26({ className }: LoaderCharlyTSwiftBulldog26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-charly-t-swift-bulldog-26 " + className : "puzel-uiverse-loader-charly-t-swift-bulldog-26"}
      style={{ display: "contents" }}
    >
      <svg className="loader" viewBox="0 0 100 100">
        <circle className="moon moon-back" />
        <circle className="planet" />
        <circle className="moon moon-front" />
      </svg>
    </div>
  )
}
