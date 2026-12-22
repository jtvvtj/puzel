export interface ButtonDoniaskimaWickedEagle30Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDoniaskimaWickedEagle30({ text = "Button", className }: ButtonDoniaskimaWickedEagle30Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-doniaskima-wicked-eagle-30 " + className : "puzel-uiverse-button-doniaskima-wicked-eagle-30"}
      style={{ display: "contents" }}
    >
      <button className="btn-17">
        <span className="text-container"><span className="text">{text}</span></span>
      </button>
    </div>
  )
}
