export interface ButtonKhaledmatalkahLightGoat63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKhaledmatalkahLightGoat63({ text = "hover me !", className }: ButtonKhaledmatalkahLightGoat63Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-khaledmatalkah-light-goat-63 " + className : "puzel-uiverse-button-khaledmatalkah-light-goat-63"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
