export interface ButtonShoh2008BrownGecko29Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonShoh2008BrownGecko29({ text = "Space", className }: ButtonShoh2008BrownGecko29Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-shoh2008-brown-gecko-29 " + className : "puzel-uiverse-button-shoh2008-brown-gecko-29"}
      style={{ display: "contents" }}
    >
      <button><div>{text}</div><div className="liquid" /></button>
    </div>
  )
}
