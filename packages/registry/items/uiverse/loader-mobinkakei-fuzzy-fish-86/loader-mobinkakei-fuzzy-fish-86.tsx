export interface LoaderMobinkakeiFuzzyFish86Props {
  /** Clase CSS */
  className?: string
}

export function LoaderMobinkakeiFuzzyFish86({ className }: LoaderMobinkakeiFuzzyFish86Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-mobinkakei-fuzzy-fish-86 " + className : "tgh-uiverse-loader-mobinkakei-fuzzy-fish-86"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="loader_cube loader_cube--color" />
        <div className="loader_cube loader_cube--glowing" />
      </div>
    </div>
  )
}
