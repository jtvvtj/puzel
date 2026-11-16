export interface ButtonLearnmyhobbyDangerousSheep52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonLearnmyhobbyDangerousSheep52({ text = "Hover", className }: ButtonLearnmyhobbyDangerousSheep52Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-learnmyhobby-dangerous-sheep-52 " + className : "tgh-uiverse-button-learnmyhobby-dangerous-sheep-52"}
      style={{ display: "contents" }}
    >
      <button><span>{text}</span></button>
    </div>
  )
}
