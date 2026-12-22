export interface LoaderChriskoziolBrightLadybug86Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderChriskoziolBrightLadybug86({ text = "loading", className }: LoaderChriskoziolBrightLadybug86Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-chriskoziol-bright-ladybug-86 " + className : "puzel-uiverse-loader-chriskoziol-bright-ladybug-86"}
      style={{ display: "contents" }}
    >
      <div className="spinnerContainer">
        <div className="spinner" />
        <div className="loader">
          <p>{text}</p>
          <div className="words">
            <span className="word">posts</span>
            {" "}
            <span className="word">images</span>
            {" "}
            <span className="word">followers</span>
            {" "}
            <span className="word">hashtags</span>
            {" "}
            <span className="word">posts</span>
          </div>
        </div>
      </div>
    </div>
  )
}
