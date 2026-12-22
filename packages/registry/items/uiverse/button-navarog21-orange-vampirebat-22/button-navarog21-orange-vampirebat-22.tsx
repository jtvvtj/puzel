export interface ButtonNavarog21OrangeVampirebat22Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNavarog21OrangeVampirebat22({ text = "Send", className }: ButtonNavarog21OrangeVampirebat22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-navarog21-orange-vampirebat-22 " + className : "puzel-uiverse-button-navarog21-orange-vampirebat-22"}
      style={{ display: "contents" }}
    >
      <button>
        <div className="state" id="moon">{text}</div>
        <div className="state" id="sun">Send</div>
        <span className="lightRotation" />
        {" "}
        <span className="lightRotation2" />
        {" "}
        <span className="lightRotation3" />
        {" "}
        <span className="lightRotation4" />
      </button>
    </div>
  )
}
