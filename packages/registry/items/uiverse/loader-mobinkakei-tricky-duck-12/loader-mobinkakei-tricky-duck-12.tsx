export interface LoaderMobinkakeiTrickyDuck12Props {
  /** Clase CSS */
  className?: string
}

export function LoaderMobinkakeiTrickyDuck12({ className }: LoaderMobinkakeiTrickyDuck12Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-mobinkakei-tricky-duck-12 " + className : "puzel-uiverse-loader-mobinkakei-tricky-duck-12"}
      style={{ display: "contents" }}
    >
      <span className="loader" />
    </div>
  )
}
