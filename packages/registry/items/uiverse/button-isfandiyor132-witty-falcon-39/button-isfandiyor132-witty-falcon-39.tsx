export interface ButtonIsfandiyor132WittyFalcon39Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonIsfandiyor132WittyFalcon39({ text = "Hover Me", className }: ButtonIsfandiyor132WittyFalcon39Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-isfandiyor132-witty-falcon-39 " + className : "puzel-uiverse-button-isfandiyor132-witty-falcon-39"}
      style={{ display: "contents" }}
    >
      <button className="btn"><span>{text}</span></button>
    </div>
  )
}
