export interface ButtonRoopaishWickedMoth24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonRoopaishWickedMoth24({ text = "Button", className }: ButtonRoopaishWickedMoth24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-roopaish-wicked-moth-24 " + className : "puzel-uiverse-button-roopaish-wicked-moth-24"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
