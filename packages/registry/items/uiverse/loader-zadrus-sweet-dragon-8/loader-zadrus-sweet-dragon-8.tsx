export interface LoaderZadrusSweetDragon8Props {
  /** Clase CSS */
  className?: string
}

export function LoaderZadrusSweetDragon8({ className }: LoaderZadrusSweetDragon8Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-zadrus-sweet-dragon-8 " + className : "puzel-uiverse-loader-zadrus-sweet-dragon-8"}
      style={{ display: "contents" }}
    >
      <div className="loading">
        <div className="diamond" />
        <div className="diamond middle" />
        <div className="diamond" />
      </div>
    </div>
  )
}
