export interface ButtonWendell47GentleCheetah21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonWendell47GentleCheetah21({ text = "Get in touch", className }: ButtonWendell47GentleCheetah21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-wendell47-gentle-cheetah-21 " + className : "puzel-uiverse-button-wendell47-gentle-cheetah-21"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}<div className="hoverEffect"><div /></div></button>
    </div>
  )
}
