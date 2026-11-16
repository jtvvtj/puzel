export interface LabelForInputProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LabelForInput({ text = "https://", className }: LabelForInputProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="input">
        <span className="label">{text}</span>
        {" "}
        <input type="text" placeholder="URL" />
      </label>
    </div>
  )
}
