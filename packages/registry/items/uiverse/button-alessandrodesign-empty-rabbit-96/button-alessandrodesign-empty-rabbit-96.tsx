export interface ButtonAlessandrodesignEmptyRabbit96Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAlessandrodesignEmptyRabbit96({ text = "Button", className }: ButtonAlessandrodesignEmptyRabbit96Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-alessandrodesign-empty-rabbit-96 " + className : "puzel-uiverse-button-alessandrodesign-empty-rabbit-96"}
      style={{ display: "contents" }}
    >
      <div className="container"><button>{text}</button></div>
    </div>
  )
}
