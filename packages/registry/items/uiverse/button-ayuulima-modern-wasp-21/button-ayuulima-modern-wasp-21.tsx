export interface ButtonAyuulimaModernWasp21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAyuulimaModernWasp21({ text = "Button", className }: ButtonAyuulimaModernWasp21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-ayuulima-modern-wasp-21 " + className : "puzel-uiverse-button-ayuulima-modern-wasp-21"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
