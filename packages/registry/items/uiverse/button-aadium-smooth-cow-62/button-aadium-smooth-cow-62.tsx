export interface ButtonAadiumSmoothCow62Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAadiumSmoothCow62({ text = "Code to Infinity", className }: ButtonAadiumSmoothCow62Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-aadium-smooth-cow-62 " + className : "puzel-uiverse-button-aadium-smooth-cow-62"}
      style={{ display: "contents" }}
    >
      <button className="cti"><div className="CTI">{text}</div></button>
    </div>
  )
}
