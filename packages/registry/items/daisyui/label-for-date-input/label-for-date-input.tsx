export interface LabelForDateInputProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LabelForDateInput({ text = "Publish date", className }: LabelForDateInputProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="input"><span className="label">{text}</span> <input type="date" /></label>
    </div>
  )
}
