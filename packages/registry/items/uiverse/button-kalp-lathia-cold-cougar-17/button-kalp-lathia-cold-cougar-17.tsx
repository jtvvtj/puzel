export interface ButtonKalpLathiaColdCougar17Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKalpLathiaColdCougar17({ text = "Hover Me", className }: ButtonKalpLathiaColdCougar17Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-kalp-lathia-cold-cougar-17 " + className : "puzel-uiverse-button-kalp-lathia-cold-cougar-17"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <span className="left" />
        {" "}
        <span>{text}</span>
        {" "}
        <span className="right" />
      </button>
    </div>
  )
}
