export interface ButtonDoniaskimaSmartBear14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDoniaskimaSmartBear14({ text = "Button", className }: ButtonDoniaskimaSmartBear14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-doniaskima-smart-bear-14 " + className : "puzel-uiverse-button-doniaskima-smart-bear-14"}
      style={{ display: "contents" }}
    >
      <button className="btn-11"><span>{text}</span></button>
    </div>
  )
}
