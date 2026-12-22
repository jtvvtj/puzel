export interface ButtonNjesenbergerThinOwl11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNjesenbergerThinOwl11({ text = "3D Button", className }: ButtonNjesenbergerThinOwl11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-njesenberger-thin-owl-11 " + className : "puzel-uiverse-button-njesenberger-thin-owl-11"}
      style={{ display: "contents" }}
    >
      <button type="button" className="button">
        <div className="button-top">{text}</div>
        <div className="button-bottom" />
        <div className="button-base" />
      </button>
    </div>
  )
}
