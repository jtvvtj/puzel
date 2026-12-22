export interface ButtonJohnCfoGreenRabbit93Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonJohnCfoGreenRabbit93({ text = "Button", className }: ButtonJohnCfoGreenRabbit93Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-john-cfo-green-rabbit-93 " + className : "puzel-uiverse-button-john-cfo-green-rabbit-93"}
      style={{ display: "contents" }}
    >
      <button className="btn"><span className="text">{text}</span></button>
    </div>
  )
}
