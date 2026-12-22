export interface LoaderRorolandCurlyStingray36Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderRorolandCurlyStingray36({ text = "loading...", className }: LoaderRorolandCurlyStingray36Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-roroland-curly-stingray-36 " + className : "puzel-uiverse-loader-roroland-curly-stingray-36"}
      style={{ display: "contents" }}
    >
      <div className="loader"><p className="text">{text}</p></div>
    </div>
  )
}
