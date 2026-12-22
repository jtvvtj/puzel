export interface ButtonShashvhatMoodyMoth69Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonShashvhatMoodyMoth69({ text = "Button", className }: ButtonShashvhatMoodyMoth69Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-shashvhat-moody-moth-69 " + className : "puzel-uiverse-button-shashvhat-moody-moth-69"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
