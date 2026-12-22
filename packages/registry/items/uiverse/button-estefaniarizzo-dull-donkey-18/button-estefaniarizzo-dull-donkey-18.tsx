export interface ButtonEstefaniarizzoDullDonkey18Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonEstefaniarizzoDullDonkey18({ text = "Click Here", className }: ButtonEstefaniarizzoDullDonkey18Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-estefaniarizzo-dull-donkey-18 " + className : "puzel-uiverse-button-estefaniarizzo-dull-donkey-18"}
      style={{ display: "contents" }}
    >
      <button className="custom-button"><span>{text}</span></button>
    </div>
  )
}
