export interface ButtonMikeandrewdesignerEvilSnake57Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMikeandrewdesignerEvilSnake57({ text = "VERSE", className }: ButtonMikeandrewdesignerEvilSnake57Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mikeandrewdesigner-evil-snake-57 " + className : "puzel-uiverse-button-mikeandrewdesigner-evil-snake-57"}
      style={{ display: "contents" }}
    >
      <button className="button"><div id="ui">UI</div>{text}</button>
    </div>
  )
}
