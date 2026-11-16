export interface ButtonPradipkaityuiuxHungryLizard38Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonPradipkaityuiuxHungryLizard38({ text = "Subscribe", className }: ButtonPradipkaityuiuxHungryLizard38Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-pradipkaityuiux-hungry-lizard-38 " + className : "tgh-uiverse-button-pradipkaityuiux-hungry-lizard-38"}
      style={{ display: "contents" }}
    >
      <button className="button"><span>{text}</span></button>
    </div>
  )
}
