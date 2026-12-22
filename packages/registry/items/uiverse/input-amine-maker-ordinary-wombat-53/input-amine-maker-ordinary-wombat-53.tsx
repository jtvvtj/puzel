export interface InputAmineMakerOrdinaryWombat53Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputAmineMakerOrdinaryWombat53({ text = "Name", className }: InputAmineMakerOrdinaryWombat53Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-amine-maker-ordinary-wombat-53 " + className : "puzel-uiverse-input-amine-maker-ordinary-wombat-53"}
      style={{ display: "contents" }}
    >
      <div className="relative">
        <input className="input-cal input-base" id="input" placeholder="" type="text" />
        {" "}
        <label id="label-input">{text}</label>
      </div>
    </div>
  )
}
