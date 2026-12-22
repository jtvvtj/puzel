export interface ButtonMartinval9NervousOwl11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMartinval9NervousOwl11({ text = "Button", className }: ButtonMartinval9NervousOwl11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-martinval9-nervous-owl-11 " + className : "puzel-uiverse-button-martinval9-nervous-owl-11"}
      style={{ display: "contents" }}
    >
      <button className="btn">{text}</button>
    </div>
  )
}
