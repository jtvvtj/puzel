export interface ButtonDevvaradpatilTerribleFrog3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDevvaradpatilTerribleFrog3({ text = "Button", className }: ButtonDevvaradpatilTerribleFrog3Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-devvaradpatil-terrible-frog-3 " + className : "tgh-uiverse-button-devvaradpatil-terrible-frog-3"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
