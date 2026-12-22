export interface ButtonKsaplayLazyLion26Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKsaplayLazyLion26({ text = "PREMIUM", className }: ButtonKsaplayLazyLion26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-ksaplay-lazy-lion-26 " + className : "puzel-uiverse-button-ksaplay-lazy-lion-26"}
      style={{ display: "contents" }}
    >
      <div className="container"><button className="button"><p>{text}</p></button></div>
    </div>
  )
}
