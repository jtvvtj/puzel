export interface LoaderVashongJollyYak23Props {
  /** Clase CSS */
  className?: string
}

export function LoaderVashongJollyYak23({ className }: LoaderVashongJollyYak23Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-vashong-jolly-yak-23 " + className : "puzel-uiverse-loader-vashong-jolly-yak-23"}
      style={{ display: "contents" }}
    >
      <div aria-live="assertive" role="alert" className="loader" />
    </div>
  )
}
