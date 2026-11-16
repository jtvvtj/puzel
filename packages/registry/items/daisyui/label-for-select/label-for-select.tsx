export interface LabelForSelectProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LabelForSelect({ text = "Type", className }: LabelForSelectProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="select">
        <span className="label">{text}</span>
        {" "}
        <select><option>Personal</option><option>Business</option></select>
      </label>
    </div>
  )
}
