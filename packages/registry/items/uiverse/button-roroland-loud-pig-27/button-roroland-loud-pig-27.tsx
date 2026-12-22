export interface ButtonRorolandLoudPig27Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonRorolandLoudPig27({ text = "View more", className }: ButtonRorolandLoudPig27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-roroland-loud-pig-27 " + className : "puzel-uiverse-button-roroland-loud-pig-27"}
      style={{ display: "contents" }}
    >
      <button><span>{text}</span></button>
    </div>
  )
}
