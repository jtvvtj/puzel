export interface ButtonHtwarriors108LazyOwl9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonHtwarriors108LazyOwl9({ text = "Click Me", className }: ButtonHtwarriors108LazyOwl9Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-htwarriors108-lazy-owl-9 " + className : "tgh-uiverse-button-htwarriors108-lazy-owl-9"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="display"><div id="msg">{text}</div></div>
        <span />
        {" "}
        <span />
      </button>
    </div>
  )
}
