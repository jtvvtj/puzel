export interface ButtonJaydipprajapati1910BigHorse30Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonJaydipprajapati1910BigHorse30({ text = "Button", className }: ButtonJaydipprajapati1910BigHorse30Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-jaydipprajapati1910-big-horse-30 " + className : "puzel-uiverse-button-jaydipprajapati1910-big-horse-30"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="circle" />
        <div className="circle" />
        <div className="button-inner">{text}</div>
      </button>
    </div>
  )
}
