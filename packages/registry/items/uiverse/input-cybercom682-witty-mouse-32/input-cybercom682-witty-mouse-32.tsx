export interface InputCybercom682WittyMouse32Props {
  /** Clase CSS */
  className?: string
}

export function InputCybercom682WittyMouse32({ className }: InputCybercom682WittyMouse32Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-cybercom682-witty-mouse-32 " + className : "puzel-uiverse-input-cybercom682-witty-mouse-32"}
      style={{ display: "contents" }}
    >
      <div className="number-control">
        <div className="number-left" />
        <input type="number" name="number" className="number-quantity" />
        <div className="number-right" />
      </div>
    </div>
  )
}
