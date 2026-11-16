export interface LoaderCarhtubeHappyPuma68Props {
  /** Clase CSS */
  className?: string
}

export function LoaderCarhtubeHappyPuma68({ className }: LoaderCarhtubeHappyPuma68Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-carhtube-happy-puma-68 " + className : "tgh-uiverse-loader-carhtube-happy-puma-68"}
      style={{ display: "contents" }}
    >
      <div className="loader"><div className="worm" /><div className="circleMiddle" /></div>
    </div>
  )
}
