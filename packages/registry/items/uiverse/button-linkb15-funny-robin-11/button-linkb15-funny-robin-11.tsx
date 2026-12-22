export interface ButtonLinkb15FunnyRobin11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonLinkb15FunnyRobin11({ text = "Button", className }: ButtonLinkb15FunnyRobin11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-linkb15-funny-robin-11 " + className : "puzel-uiverse-button-linkb15-funny-robin-11"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
