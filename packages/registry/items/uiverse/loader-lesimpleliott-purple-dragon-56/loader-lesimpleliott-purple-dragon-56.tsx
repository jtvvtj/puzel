export interface LoaderLesimpleliottPurpleDragon56Props {
  /** Clase CSS */
  className?: string
}

export function LoaderLesimpleliottPurpleDragon56({ className }: LoaderLesimpleliottPurpleDragon56Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-lesimpleliott-purple-dragon-56 " + className : "puzel-uiverse-loader-lesimpleliott-purple-dragon-56"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="loader__balls">
          <div className="loader__balls__group">
            <div className="ball item1" />
            <div className="ball item1" />
            <div className="ball item1" />
          </div>
          <div className="loader__balls__group">
            <div className="ball item2" />
            <div className="ball item2" />
            <div className="ball item2" />
          </div>
          <div className="loader__balls__group">
            <div className="ball item3" />
            <div className="ball item3" />
            <div className="ball item3" />
          </div>
        </div>
      </div>
    </div>
  )
}
