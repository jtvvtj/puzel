export interface ButtonZjssunCurlySeahorse76Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonZjssunCurlySeahorse76({ text = "Button", className }: ButtonZjssunCurlySeahorse76Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-zjssun-curly-seahorse-76 " + className : "tgh-uiverse-button-zjssun-curly-seahorse-76"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
