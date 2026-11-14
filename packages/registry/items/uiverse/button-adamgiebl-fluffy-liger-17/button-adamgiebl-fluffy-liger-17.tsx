export interface ButtonAdamgieblFluffyLiger17Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAdamgieblFluffyLiger17({ text = "Button", className }: ButtonAdamgieblFluffyLiger17Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-adamgiebl-fluffy-liger-17 " + className : "tgh-uiverse-button-adamgiebl-fluffy-liger-17"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
