export interface IndicatorForAnInputProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function IndicatorForAnInput({ text = "Required", className }: IndicatorForAnInputProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="indicator">
        <span className="indicator-item badge">{text}</span>
        {" "}
        <input type="text" placeholder="Your email address" className="input" />
      </div>
    </div>
  )
}
