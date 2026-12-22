export interface ButtonTaniadouWittyRabbit59Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonTaniadouWittyRabbit59({ text = "Button", className }: ButtonTaniadouWittyRabbit59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-taniadou-witty-rabbit-59 " + className : "puzel-uiverse-button-taniadou-witty-rabbit-59"}
      style={{ display: "contents" }}
    >
      <div className="button">{text}<span className="button-border" /></div>
    </div>
  )
}
