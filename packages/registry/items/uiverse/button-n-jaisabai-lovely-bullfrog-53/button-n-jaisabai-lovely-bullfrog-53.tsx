export interface ButtonNJaisabaiLovelyBullfrog53Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNJaisabaiLovelyBullfrog53({ text = "EXPLORE GALAXY", className }: ButtonNJaisabaiLovelyBullfrog53Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-n-jaisabai-lovely-bullfrog-53 " + className : "puzel-uiverse-button-n-jaisabai-lovely-bullfrog-53"}
      style={{ display: "contents" }}
    >
      <div className="button">{text}</div>
    </div>
  )
}
